// Sends a payment receipt or a course certificate PDF by email (Resend) or
// WhatsApp (Twilio).
//
// Called by the app (src/data/supabase/server.ts → POST /receipt-deliveries)
// with the signed-in user's JWT. The user must hold a billing role in the
// centre; the centre must have the channel enabled in centre_settings and the
// provider credentials saved (private.centre_messaging_credentials, read with
// the service role only).
//
// Body: ReceiptDeliveryRequest & { centre: string }
// 201:  ReceiptDeliveryResult
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  channelSettingsError,
  PROVIDER_OF,
  validateDeliveryRequest,
} from "../../../src/data/receiptDelivery.ts";
import type {
  ReceiptDeliveryRequest,
  ReceiptDeliveryResult,
} from "../../../src/data/receiptDelivery.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/** Signed links to WhatsApp attachments stay valid this long (Twilio fetches once). */
const MEDIA_URL_SECONDS = 60 * 60 * 24 * 7;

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

const now = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

const fromBase64 = (data: string) =>
  Uint8Array.from(atob(data), (char) => char.charCodeAt(0));

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

async function sendEmail(
  req: ReceiptDeliveryRequest,
  from: string,
  secret: Record<string, string>,
): Promise<string> {
  const certificate = req.kind === "certificate";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret.api_key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `${req.centre_name.replace(/[<>"]/g, "")} <${from}>`,
      to: [req.to],
      subject: `${certificate ? "Certificado" : "Recibo"} Nº ${req.receipt_number} · ${req.centre_name}`,
      text: req.message,
      html:
        `<p>${escapeHtml(req.message)}</p>` +
        `<p style="color:#6E6668;font-size:12px">O ${certificate ? "certificado" : "recibo"} segue em anexo (PDF).</p>`,
      attachments: [{ filename: req.file_name, content: req.pdf_base64 }],
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      `Resend ${response.status}: ${body?.message || body?.name || "error"}`,
    );
  return String(body.id ?? "");
}

async function sendWhatsapp(
  req: ReceiptDeliveryRequest,
  from: string,
  secret: Record<string, string>,
  mediaUrl: string,
): Promise<string> {
  const form = new URLSearchParams({
    From: `whatsapp:${from}`,
    To: `whatsapp:${req.to}`,
    Body: req.message,
    MediaUrl: mediaUrl,
  });
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(secret.account_sid)}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization:
          "Basic " + btoa(`${secret.account_sid}:${secret.auth_token}`),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form,
    },
  );
  const body = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      `Twilio ${response.status}: ${body?.message || "error"}${body?.code ? ` (${body.code})` : ""}`,
    );
  return String(body.sid ?? "");
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS")
    return new Response("ok", { headers: CORS });
  if (request.method !== "POST")
    return problem(405, "Method Not Allowed", "Use POST.");

  const authorization = request.headers.get("Authorization") ?? "";
  if (!authorization.startsWith("Bearer "))
    return problem(401, "Unauthorized", "Sign in to send receipts.");

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return problem(400, "Bad Request", "The request body must be valid JSON.");
  }
  const centre = typeof body?.centre === "string" ? body.centre : "";
  if (!centre) return problem(400, "Bad Request", "centre is required.");
  const valid = validateDeliveryRequest(body);
  if (valid.ok !== true)
    return problem(400, "Bad Request", (valid as { detail: string }).detail);
  const req = valid.value;

  const url = env("SUPABASE_URL");
  const anonKey = env("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY");
  const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY");

  // The caller's role, checked with their own token.
  const asUser = createClient(url, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const allowed = await asUser.rpc("can_send_receipts", { p_centre: centre });
  if (allowed.error || allowed.data !== true)
    return problem(
      403,
      "Role not permitted",
      "Only the Gestor principal and the Secretaria send receipts.",
    );

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
  const settings = await admin
    .from("centre_settings")
    .select(
      "receipt_email_enabled, receipt_email_from, receipt_whatsapp_enabled, receipt_whatsapp_from",
    )
    .eq("centre_id", centre)
    .eq("id", "default")
    .maybeSingle();
  if (settings.error)
    return problem(500, "Internal Server Error", settings.error.message);
  const notEnabled = channelSettingsError(
    req.channel,
    settings.data ?? undefined,
  );
  if (notEnabled)
    return problem(409, "Receipt delivery not configured", notEnabled);

  const provider = PROVIDER_OF[req.channel];
  const secret = await admin.rpc("messaging_credentials_for_send", {
    p_centre: centre,
    p_provider: provider,
  });
  if (secret.error)
    return problem(500, "Internal Server Error", secret.error.message);
  if (!secret.data)
    return problem(
      409,
      "Receipt delivery not configured",
      `The ${provider} credentials are not configured for this centre.`,
    );

  try {
    let id: string;
    if (req.channel === "email") {
      id = await sendEmail(req, settings.data!.receipt_email_from, secret.data);
    } else {
      // Twilio fetches the attachment from a URL: a short-lived signed link.
      const prefix = req.kind === "certificate" ? "certificado-" : "";
      const object = `${centre}/${prefix}${req.receipt_number.replace("/", "-")}-${Date.now()}.pdf`;
      const bucket = admin.storage.from("receipts");
      const upload = await bucket.upload(object, fromBase64(req.pdf_base64), {
        contentType: "application/pdf",
        upsert: true,
      });
      if (upload.error) throw new Error(upload.error.message);
      const signed = await bucket.createSignedUrl(object, MEDIA_URL_SECONDS);
      if (signed.error || !signed.data)
        throw new Error(signed.error?.message ?? "No signed URL");
      id = await sendWhatsapp(
        req,
        settings.data!.receipt_whatsapp_from,
        secret.data,
        signed.data.signedUrl,
      );
    }
    const result: ReceiptDeliveryResult = {
      channel: req.channel,
      to: req.to,
      status: "sent",
      sent_at: now(),
      provider_message_id: id,
    };
    return json(201, result);
  } catch (error) {
    return problem(
      502,
      "Receipt not sent",
      error instanceof Error ? error.message : String(error),
    );
  }
});
