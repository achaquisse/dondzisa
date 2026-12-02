/**
 * Direct delivery of payment receipts: by email (Resend) and by WhatsApp
 * (Twilio). Shared by the mock API, the Supabase adapter, the Edge Function
 * contract and the app.
 *
 * The centre's preferences (enabled channels, sender address/number, who
 * receives) live in the centre settings, readable by every role. Provider
 * credentials never reach the browser after they are saved: they are written
 * through `PUT /messaging-credentials/{provider}` and only a hint (last
 * characters) is read back.
 */

export const RECEIPT_CHANNELS = ["email", "whatsapp"] as const;
export type ReceiptChannel = (typeof RECEIPT_CHANNELS)[number];

export const MESSAGING_PROVIDERS = ["resend", "twilio"] as const;
export type MessagingProvider = (typeof MESSAGING_PROVIDERS)[number];

export const PROVIDER_OF: Record<ReceiptChannel, MessagingProvider> = {
  email: "resend",
  whatsapp: "twilio",
};

/** Who receives receipts sent by WhatsApp. */
export const RECEIPT_RECIPIENTS = ["guardian", "student", "both"] as const;
export type ReceiptRecipient = (typeof RECEIPT_RECIPIENTS)[number];

/** Credential fields each provider needs. */
export const PROVIDER_FIELDS: Record<MessagingProvider, readonly string[]> = {
  resend: ["api_key"],
  twilio: ["account_sid", "auth_token"],
};

/** Largest receipt PDF accepted (base64 decoded). */
export const MAX_RECEIPT_PDF_BYTES = 2 * 1024 * 1024;

export type CredentialStatus = {
  configured: boolean;
  hint: string;
  updated_at: string | null;
};

export type CredentialsStatus = Record<MessagingProvider, CredentialStatus>;

export const EMPTY_CREDENTIALS: CredentialsStatus = {
  resend: { configured: false, hint: "", updated_at: null },
  twilio: { configured: false, hint: "", updated_at: null },
};

/** Documents sent through the same channels: receipts and certificates. */
export const DELIVERY_KINDS = ["receipt", "certificate"] as const;
export type DeliveryKind = (typeof DELIVERY_KINDS)[number];

export type ReceiptDeliveryRequest = {
  channel: ReceiptChannel;
  /** What is sent ("receipt" when absent). */
  kind?: DeliveryKind;
  to: string;
  receipt_number: string;
  student_name: string;
  centre_name: string;
  file_name: string;
  /** The receipt PDF, base64 without a data: prefix. */
  pdf_base64: string;
  message: string;
};

export type ReceiptDeliveryResult = {
  channel: ReceiptChannel;
  to: string;
  status: "sent";
  sent_at: string;
  provider_message_id: string;
};

/** Delivery record kept with the receipt (charge-receipts item). */
export type ReceiptDelivery = { to: string; at: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

export const isEmail = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 254 && EMAIL.test(value.trim());

/**
 * A phone number in E.164 form for WhatsApp. Mozambican numbers may be typed
 * without the country code ("84 123 4567"). Returns "" when not usable.
 */
export function whatsappNumber(phone: unknown): string {
  if (typeof phone !== "string") return "";
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (trimmed.startsWith("+") || trimmed.startsWith("00")) {
    const intl = trimmed.startsWith("00") ? digits.slice(2) : digits;
    return intl.length >= 8 && intl.length <= 15 ? "+" + intl : "";
  }
  if (/^8[2-7]\d{7}$/.test(digits)) return "+258" + digits;
  if (/^2588[2-7]\d{7}$/.test(digits)) return "+" + digits;
  return "";
}

/** The wa.me link that opens a chat with `phone` (no "+"). */
export function whatsappChatUrl(phone: string, text: string): string {
  const number = whatsappNumber(phone).replace(/^\+/, "");
  const query = text ? "?text=" + encodeURIComponent(text) : "";
  return "https://wa.me/" + number + query;
}

/** Phones that receive a receipt by WhatsApp, given the centre preference. */
export function whatsappRecipients(
  recipient: ReceiptRecipient | undefined,
  student: { phone?: string; gPhone?: string },
): string[] {
  const own = whatsappNumber(student.phone);
  const guardian = whatsappNumber(student.gPhone);
  const pick =
    recipient === "student"
      ? [own]
      : recipient === "both"
        ? [guardian, own]
        : [guardian || own];
  return [...new Set(pick.filter(Boolean))];
}

/** The message sent with a certificate. */
export function certificateMessage(r: {
  centreName: string;
  studentName: string;
  courseName: string;
  certificateNumber: string;
}): string {
  return (
    `${r.centreName}: certificado Nº ${r.certificateNumber} de ${r.studentName}` +
    ` · ${r.courseName}. Parabéns pela conclusão!`
  );
}

/** The message sent with a receipt. */
export function receiptMessage(r: {
  centreName: string;
  studentName: string;
  receiptNumber: string;
  amount: string;
}): string {
  return (
    `${r.centreName}: recibo Nº ${r.receiptNumber} de ${r.studentName}` +
    ` · ${r.amount}. Obrigado pelo pagamento.`
  );
}

type Valid<T> = { ok: true; value: T } | { ok: false; detail: string };

const text = (value: unknown, min: number, max: number) =>
  typeof value === "string" &&
  value.trim().length >= min &&
  value.length <= max;

/** Checks a POST /receipt-deliveries body. */
export function validateDeliveryRequest(
  body: unknown,
): Valid<ReceiptDeliveryRequest> {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return { ok: false, detail: "The request body must be an object." };
  const b = body as Record<string, unknown>;
  if (!(RECEIPT_CHANNELS as readonly unknown[]).includes(b.channel))
    return { ok: false, detail: 'channel must be "email" or "whatsapp".' };
  const channel = b.channel as ReceiptChannel;
  if (
    b.kind !== undefined &&
    !(DELIVERY_KINDS as readonly unknown[]).includes(b.kind)
  )
    return { ok: false, detail: 'kind must be "receipt" or "certificate".' };
  const kind = (b.kind as DeliveryKind | undefined) ?? "receipt";
  const to =
    channel === "email"
      ? isEmail(b.to)
        ? (b.to as string).trim()
        : ""
      : whatsappNumber(b.to);
  if (!to)
    return {
      ok: false,
      detail:
        channel === "email"
          ? "to must be a valid email address."
          : "to must be a valid phone number.",
    };
  if (
    !text(b.receipt_number, 1, 20) ||
    !/^\d{4}\/\d+$/.test(b.receipt_number as string)
  )
    return { ok: false, detail: "receipt_number has an invalid format." };
  if (!text(b.student_name, 1, 120))
    return { ok: false, detail: "student_name must have 1 to 120 characters." };
  if (!text(b.centre_name, 1, 120))
    return { ok: false, detail: "centre_name must have 1 to 120 characters." };
  if (
    !text(b.file_name, 5, 120) ||
    !/^[\w.\- ]+\.pdf$/u.test(b.file_name as string)
  )
    return { ok: false, detail: "file_name must be a .pdf file name." };
  if (!text(b.message, 1, 1000))
    return { ok: false, detail: "message must have 1 to 1000 characters." };
  const pdf = typeof b.pdf_base64 === "string" ? b.pdf_base64 : "";
  if (!pdf || !BASE64.test(pdf))
    return { ok: false, detail: "pdf_base64 must be base64 encoded." };
  if (Math.floor((pdf.length * 3) / 4) > MAX_RECEIPT_PDF_BYTES)
    return { ok: false, detail: "The receipt PDF is too large." };
  return {
    ok: true,
    value: {
      channel,
      kind,
      to,
      receipt_number: b.receipt_number as string,
      student_name: (b.student_name as string).trim(),
      centre_name: (b.centre_name as string).trim(),
      file_name: b.file_name as string,
      pdf_base64: pdf,
      message: (b.message as string).trim(),
    },
  };
}

/** Checks a PUT /messaging-credentials/{provider} body. */
export function validateCredentials(
  provider: string,
  body: unknown,
): Valid<Record<string, string>> {
  if (!(MESSAGING_PROVIDERS as readonly string[]).includes(provider))
    return { ok: false, detail: 'provider must be "resend" or "twilio".' };
  if (!body || typeof body !== "object" || Array.isArray(body))
    return { ok: false, detail: "The request body must be an object." };
  const values: Record<string, string> = {};
  for (const field of PROVIDER_FIELDS[provider as MessagingProvider]) {
    const value = (body as Record<string, unknown>)[field];
    if (!text(value, 8, 200) || /\s/.test((value as string).trim()))
      return { ok: false, detail: `${field} is missing or invalid.` };
    values[field] = (value as string).trim();
  }
  if (provider === "resend" && !values.api_key.startsWith("re_"))
    return { ok: false, detail: 'api_key must start with "re_".' };
  if (provider === "twilio" && !/^AC[0-9a-fA-F]{32}$/.test(values.account_sid))
    return {
      ok: false,
      detail: "account_sid must look like AC followed by 32 hex digits.",
    };
  return { ok: true, value: values };
}

/** The senders of a centre's receipts (set by platform administrators). */
export type ReceiptSenders = { email_from: string; whatsapp_from: string };

/** Checks a PUT /admin/centres/{id}/receipt-delivery body ("" removes). */
export function validateSenders(body: unknown): Valid<ReceiptSenders> {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return { ok: false, detail: "The request body must be an object." };
  const b = body as Record<string, unknown>;
  const email = typeof b.email_from === "string" ? b.email_from.trim() : "";
  const phone =
    typeof b.whatsapp_from === "string" ? b.whatsapp_from.trim() : "";
  if (b.email_from !== undefined && typeof b.email_from !== "string")
    return { ok: false, detail: "email_from must be a string." };
  if (b.whatsapp_from !== undefined && typeof b.whatsapp_from !== "string")
    return { ok: false, detail: "whatsapp_from must be a string." };
  if (email && !isEmail(email))
    return { ok: false, detail: "email_from is not a valid email address." };
  const number = phone ? whatsappNumber(phone) : "";
  if (phone && !number)
    return { ok: false, detail: "whatsapp_from is not a valid phone number." };
  return { ok: true, value: { email_from: email, whatsapp_from: number } };
}

/** The part of a credential shown back once saved. */
export function credentialHint(
  provider: MessagingProvider,
  values: Record<string, string>,
): string {
  const key = provider === "resend" ? values.api_key : values.account_sid;
  return "…" + key.slice(-4);
}

/** Checks the centre settings allow sending by `channel`. */
export function channelSettingsError(
  channel: ReceiptChannel,
  settings: Record<string, unknown> | undefined,
): string {
  if (channel === "email") {
    if (settings?.receipt_email_enabled !== true)
      return "Sending receipts by email is not enabled for this centre.";
    if (!isEmail(settings.receipt_email_from))
      return "The centre has no valid sender email address.";
    return "";
  }
  if (settings?.receipt_whatsapp_enabled !== true)
    return "Sending receipts by WhatsApp is not enabled for this centre.";
  if (!whatsappNumber(settings.receipt_whatsapp_from))
    return "The centre has no valid WhatsApp sender number.";
  return "";
}
