/**
 * The email with an invitation. Shared by the mock API, the Supabase adapter,
 * the Edge Function that sends it (supabase/functions/send-invitation) and
 * the app.
 *
 * It goes out through the centre's own email provider, set up by the platform
 * administrators for its receipts (see receiptDelivery.ts), whether or not
 * the centre sends receipts by email.
 *
 *   POST /centres/{centre}/user-invitations/{id}/email   Gestores principais
 *   POST /admin/centres/{centre}/invitations/{id}/email  platform administrators
 */
import { isEmail } from "./receiptDelivery.ts";

export type InvitationDelivery = {
  status: "sent";
  to: string;
  sent_at: string;
};

/** Why the centre cannot send invitations by email; "" when it can. */
export function invitationSetupError(
  sender: unknown,
  credentials: boolean,
): string {
  if (!isEmail(sender)) return "The centre has no valid sender email address.";
  return credentials
    ? ""
    : "The resend credentials are not configured for this centre.";
}

/** The page where an invitation is accepted. */
export const invitationLink = (site: string, id: string) =>
  site.replace(/\/+$/, "") + "/convite/" + encodeURIComponent(id);

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

/** One line of text: names reach the subject and the sender of the email. */
const line = (text: string) => text.replace(/\s+/g, " ").trim();

export function invitationEmail(invitation: {
  /** The email invited, which is the Google account to sign in with. */
  email: string;
  name: string;
  role: string;
  centre: string;
  invitedBy: string;
  link: string;
}): { subject: string; text: string; html: string } {
  const { email, link } = invitation;
  const name = line(invitation.name),
    role = line(invitation.role),
    centre = line(invitation.centre),
    invitedBy = line(invitation.invitedBy);
  const greeting = name ? `Olá, ${name}.` : "Olá.";
  const intro =
    (invitedBy ? `${invitedBy} enviou-lhe um convite` : "Recebeu um convite") +
    ` para aceder ao centro ${centre} na plataforma Dondzisa.`;
  const access = `Função: ${role}`;
  const how = `Para aceitar, abra a ligação abaixo e inicie sessão com a conta Google ${email}.`;
  const ending =
    "O convite não tem prazo. Se não esperava esta mensagem, pode ignorá-la.";
  return {
    subject: `Convite para aceder a ${centre}`,
    text: [greeting, intro, access, how, link, ending].join("\n\n"),
    html:
      [greeting, intro, access, how]
        .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
        .join("") +
      `<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#D9123F;color:#fff;text-decoration:none;border-radius:999px;padding:11px 20px">Aceitar convite</a></p>` +
      `<p style="color:#6E6668;font-size:12px">${escapeHtml(link)}</p>` +
      `<p style="color:#6E6668;font-size:12px">${escapeHtml(ending)}</p>`,
  };
}
