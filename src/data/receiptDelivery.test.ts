import assert from "node:assert/strict";
import { test } from "node:test";
import {
  channelSettingsError,
  validateCredentials,
  validateDeliveryRequest,
  whatsappChatUrl,
  whatsappNumber,
  whatsappRecipients,
} from "./receiptDelivery.ts";

test("WhatsApp numbers are normalised to E.164 (Mozambique by default)", () => {
  assert.equal(whatsappNumber("84 123 4567"), "+258841234567");
  assert.equal(whatsappNumber("258 86 123 4567"), "+258861234567");
  assert.equal(whatsappNumber("+351 912 345 678"), "+351912345678");
  assert.equal(whatsappNumber("00258841234567"), "+258841234567");
  assert.equal(whatsappNumber("21 123 456"), "");
  assert.equal(whatsappNumber(""), "");
  assert.equal(
    whatsappChatUrl("84 123 4567", "Olá"),
    "https://wa.me/258841234567?text=Ol%C3%A1",
  );
});

test("WhatsApp receipts go to the guardian first, per centre preference", () => {
  const student = { phone: "84 111 1111", gPhone: "85 222 2222" };
  assert.deepEqual(whatsappRecipients("guardian", student), ["+258852222222"]);
  assert.deepEqual(whatsappRecipients(undefined, { phone: "84 111 1111" }), [
    "+258841111111",
  ]);
  assert.deepEqual(whatsappRecipients("student", student), ["+258841111111"]);
  assert.deepEqual(whatsappRecipients("both", student), [
    "+258852222222",
    "+258841111111",
  ]);
  assert.deepEqual(whatsappRecipients("both", { phone: "x" }), []);
});

test("delivery requests and credentials are validated", () => {
  const base = {
    channel: "email",
    to: "ana@example.com",
    receipt_number: "2026/7",
    student_name: "Ana",
    centre_name: "Centro",
    file_name: "recibo-2026-7.pdf",
    pdf_base64: "JVBERi0=",
    message: "Recibo",
  };
  assert.equal(validateDeliveryRequest(base).ok, true);
  const plain = validateDeliveryRequest(base);
  assert.equal(plain.ok && plain.value.kind, "receipt");
  const certificate = validateDeliveryRequest({ ...base, kind: "certificate" });
  assert.equal(certificate.ok && certificate.value.kind, "certificate");
  assert.equal(validateDeliveryRequest({ ...base, kind: "x" }).ok, false);
  assert.equal(validateDeliveryRequest({ ...base, to: "x" }).ok, false);
  assert.equal(
    validateDeliveryRequest({ ...base, receipt_number: "7" }).ok,
    false,
  );
  assert.equal(
    validateDeliveryRequest({ ...base, file_name: "../x.sh" }).ok,
    false,
  );
  assert.equal(
    validateDeliveryRequest({ ...base, pdf_base64: "%%" }).ok,
    false,
  );
  const wa = validateDeliveryRequest({
    ...base,
    channel: "whatsapp",
    to: "84 123 4567",
  });
  assert.equal(wa.ok && wa.value.to, "+258841234567");

  assert.equal(
    validateCredentials("resend", { api_key: "re_abcdefgh" }).ok,
    true,
  );
  assert.equal(
    validateCredentials("resend", { api_key: "abcdefghij" }).ok,
    false,
  );
  assert.equal(
    validateCredentials("twilio", {
      account_sid: "AC" + "a".repeat(32),
      auth_token: "secret-token",
    }).ok,
    true,
  );
  assert.equal(
    validateCredentials("twilio", { account_sid: "AC1", auth_token: "x" }).ok,
    false,
  );
  assert.equal(validateCredentials("sms", {}).ok, false);
});

test("channels need to be enabled with a valid sender", () => {
  assert.notEqual(channelSettingsError("email", undefined), "");
  assert.notEqual(
    channelSettingsError("email", { receipt_email_enabled: true }),
    "",
  );
  assert.equal(
    channelSettingsError("email", {
      receipt_email_enabled: true,
      receipt_email_from: "recibos@centro.co.mz",
    }),
    "",
  );
  assert.equal(
    channelSettingsError("whatsapp", {
      receipt_whatsapp_enabled: true,
      receipt_whatsapp_from: "+14155238886",
    }),
    "",
  );
});
