// Sends an invitation to a centre by email (Resend), and records when.
//
// Called by the app (src/data/supabase/server.ts → POST
// /centres/{centre}/user-invitations/{id}/email) with the signed-in user's
// JWT. can_send_invitation() decides who may: the Gestores principais of the
// centre, and platform administrators, who alone invite Gestores principais.
// The email goes out through the centre's own provider, set up in
// /administrator; its credentials are read with the service role only.
//
// SITE_URL is the address of the web app, for the link in the email
// (scripts/publish-supabase.sh sets it).
//
// Body: { centre: string, invitation: string }
// 201:  InvitationDelivery
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  invitationEmail,
  invitationLink,
  invitationSetupError,
} from "../../../src/data/invitationEmail.ts";
import type { InvitationDelivery } from "../../../src/data/invitationEmail.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

const problem = (status: number, title: string, detail: string) =>
  new Response(JSON.stringify({ title, status, detail }), {
    status,
    headers: { ...CORS, "Content-Type": "application/problem+json" },
  });

const env = (name: string, ...fallbacks: string[]) => {
  for (const key of [name, ...fallbacks]) {
    const value = Deno.env.get(key);
    if (value) return value;
  }
  throw new Error(`Missing environment variable ${name}`);
};

/** The web app's address; a local one needs no configuration. */
function siteUrl(request: Request): string {
  const configured = Deno.env.get("SITE_URL");
  if (configured) return configured;
  const origin = request.headers.get("Origin") ?? "";
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    ? origin
    : "";
}

async function sendEmail(
  message: {
    from: string;
    to: string[];
    subject: string;
    text: string;
    html: string;
  },
  apiKey: string,
) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(message),
  });
  if (response.ok) return;
  const body = await response.json().catch(() => ({}));
  throw new Error(
    `Resend ${response.status}: ${body?.message || body?.name || "error"}`,
  );
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS")
    return new Response("ok", { headers: CORS });
  if (request.method !== "POST")
    return problem(405, "Method Not Allowed", "Use POST.");

  const authorization = request.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer "))
    return problem(401, "Unauthorized", "Sign in to send invitations.");

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return problem(400, "Bad Request", "The request body must be valid JSON.");
  }
  const centre = typeof body?.centre === "string" ? body.centre : "";
  const id = typeof body?.invitation === "string" ? body.invitation : "";
  if (!centre || !id)
    return problem(400, "Bad Request", "centre and invitation are required.");

  const site = siteUrl(request);
  if (!site)
    return problem(
      500,
      "Internal Server Error",
      "The SITE_URL secret of the Edge Functions is not set.",
    );
  const url = env("SUPABASE_URL");
  const anonKey = env("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY");

  // Whether the caller may send it, checked with their own token.
  const asUser = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const allowed = await asUser.rpc("can_send_invitation", {
    p_centre: centre,
    p_invitation: id,
  });
  if (allowed.error || allowed.data !== true)
    return problem(
      403,
      "Role not permitted",
      "The invitation does not exist or the account may not send it.",
    );

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
  const [invitation, place, settings, secret] = await Promise.all([
    admin
      .from("user_invitations")
      .select("email, name, role_id, invited_by_name")
      .eq("centre_id", centre)
      .eq("id", id)
      .single(),
    admin.from("centres").select("name").eq("id", centre).single(),
    admin
      .from("centre_settings")
      .select("receipt_email_from")
      .eq("centre_id", centre)
      .eq("id", "default")
      .maybeSingle(),
    admin.rpc("messaging_credentials_for_send", {
      p_centre: centre,
      p_provider: "resend",
    }),
  ]);
  const failed =
    invitation.error ?? place.error ?? settings.error ?? secret.error;
  if (failed) return problem(500, "Internal Server Error", failed.message);

  const from = settings.data?.receipt_email_from;
  const notReady = invitationSetupError(from, !!secret.data?.api_key);
  if (notReady) return problem(409, "Email not configured", notReady);

  const role = await admin
    .from("roles")
    .select("name")
    .eq("id", invitation.data.role_id)
    .single();
  if (role.error)
    return problem(500, "Internal Server Error", role.error.message);

  const to = invitation.data.email as string;
  try {
    await sendEmail(
      {
        from: `${place.data.name.replace(/[<>"\r\n]/g, "")} <${from}>`,
        to: [to],
        ...invitationEmail({
          email: to,
          name: invitation.data.name ?? "",
          role: role.data.name,
          centre: place.data.name,
          invitedBy: invitation.data.invited_by_name ?? "",
          link: invitationLink(site, id),
        }),
      },
      secret.data.api_key,
    );
  } catch (error) {
    return problem(
      502,
      "Invitation not sent",
      error instanceof Error ? error.message : String(error),
    );
  }

  const sentAt = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const saved = await admin
    .from("user_invitations")
    .update({ emailed_at: sentAt })
    .eq("centre_id", centre)
    .eq("id", id);
  // The email is out: failing here would only make the user send it again.
  if (saved.error) console.error("emailed_at not saved:", saved.error.message);
  const result: InvitationDelivery = { status: "sent", to, sent_at: sentAt };
  return json(201, result);
});
