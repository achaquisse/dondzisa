import assert from "node:assert/strict";
import { test } from "node:test";
import {
  invitationEmail,
  invitationLink,
  invitationSetupError,
} from "./invitationEmail.ts";

const invitation = {
  email: "nova.prof@example.com",
  name: "Nova",
  role: "Professor",
  centre: "Omniscience School",
  invitedBy: "Américo Chaquisse",
  link: "https://app.example.com/convite/i42",
};

test("the link leads to the page where the invitation is accepted", () => {
  assert.equal(
    invitationLink("https://app.example.com/", "i42"),
    "https://app.example.com/convite/i42",
  );
  assert.equal(
    invitationLink("https://app.example.com", "a/b"),
    "https://app.example.com/convite/a%2Fb",
  );
});

test("the email says who invites, where, as what and how to accept", () => {
  const { subject, text, html } = invitationEmail(invitation);
  assert.equal(subject, "Convite para aceder a Omniscience School");
  for (const part of [
    "Olá, Nova.",
    "Américo Chaquisse enviou-lhe um convite",
    "Função: Professor",
    "conta Google nova.prof@example.com",
    invitation.link,
  ]) {
    assert.ok(text.includes(part), part);
    assert.ok(html.includes(part), part);
  }
  const anonymous = invitationEmail({ ...invitation, name: "", invitedBy: "" });
  assert.ok(anonymous.text.startsWith("Olá.\n\nRecebeu um convite para"));
});

test("names cannot add markup or lines to the email", () => {
  const { subject, html } = invitationEmail({
    ...invitation,
    name: '<img src="x">',
    centre: "Centro\r\nBcc: todos@example.com",
  });
  assert.ok(!html.includes("<img"));
  assert.ok(!/[\r\n]/.test(subject));
});

test("sending needs the centre's sender and credentials", () => {
  assert.equal(invitationSetupError("centro@example.com", true), "");
  assert.notEqual(invitationSetupError("centro@example.com", false), "");
  assert.notEqual(invitationSetupError("", true), "");
  assert.notEqual(invitationSetupError(null, true), "");
});
