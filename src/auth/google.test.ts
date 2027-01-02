import assert from "node:assert/strict";
import { test } from "node:test";
import {
  GOOGLE_CLIENT_ID_PLACEHOLDER,
  isGoogleConfigured,
  readGoogleConfig,
} from "./googleConfig.ts";
import {
  createMockCredential,
  MOCK_GOOGLE_ACCOUNTS,
  profilePictureForEmail,
  readMockCredential,
  readUnverifiedIdToken,
  renderGoogleSignInButton,
} from "./googleIdentity.ts";

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

test("Google integration defaults to the mock with a placeholder client ID", () => {
  const config = readGoogleConfig({});
  assert.equal(config.mode, "mock");
  assert.equal(config.clientId, GOOGLE_CLIENT_ID_PLACEHOLDER);
  assert.equal(config.scriptUrl, "https://accounts.google.com/gsi/client");
  assert.equal(isGoogleConfigured(config), true);
});

test("real Google mode requires a client ID to be configured", () => {
  assert.equal(
    isGoogleConfigured(readGoogleConfig({ VITE_GOOGLE_AUTH_MODE: "real" })),
    false,
  );
  const config = readGoogleConfig({
    VITE_GOOGLE_AUTH_MODE: "real",
    VITE_GOOGLE_CLIENT_ID: " 123.apps.googleusercontent.com ",
    VITE_GOOGLE_HOSTED_DOMAIN: "omniscience.co.mz",
  });
  assert.equal(config.clientId, "123.apps.googleusercontent.com");
  assert.equal(config.hostedDomain, "omniscience.co.mz");
  assert.equal(isGoogleConfigured(config), true);
});

test("Supabase mode needs no client ID in the app", () => {
  const config = readGoogleConfig({ VITE_GOOGLE_AUTH_MODE: "supabase" });
  assert.equal(config.mode, "supabase");
  assert.equal(isGoogleConfigured(config), true);
});

test("real Google sign-in renders a FedCM button and forwards credentials", async () => {
  const config = readGoogleConfig({
    VITE_GOOGLE_AUTH_MODE: "real",
    VITE_GOOGLE_CLIENT_ID: "123.apps.googleusercontent.com",
    VITE_GOOGLE_HOSTED_DOMAIN: "omniscience.co.mz",
  });
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const element = { clientWidth: 320 } as HTMLElement;
  let options: Record<string, unknown> = {};
  let buttonOptions: Record<string, unknown> = {};
  let buttonElement: HTMLElement | undefined;
  let receivedCredential = "";
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      google: {
        accounts: {
          id: {
            initialize(value: Record<string, unknown>) {
              options = value;
            },
            renderButton(target: HTMLElement, value: Record<string, unknown>) {
              buttonElement = target;
              buttonOptions = value;
            },
          },
        },
      },
    },
  });
  try {
    await renderGoogleSignInButton(
      element,
      (credential) => {
        receivedCredential = credential;
      },
      config,
    );
    assert.equal(options.client_id, config.clientId);
    assert.equal(options.hd, config.hostedDomain);
    assert.equal(options.use_fedcm_for_button, true);
    assert.equal(buttonElement, element);
    assert.equal(buttonOptions.width, 320);
    (options.callback as (response: { credential?: string }) => void)({});
    assert.equal(receivedCredential, "");
    (options.callback as (response: { credential?: string }) => void)({
      credential: "google-id-token",
    });
    assert.equal(receivedCredential, "google-id-token");
  } finally {
    if (previousWindow)
      Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("mock credentials round-trip every mock account, including accented names", () => {
  for (const account of MOCK_GOOGLE_ACCOUNTS)
    assert.deepEqual(
      readMockCredential(createMockCredential(account)),
      account,
    );
});

test("malformed mock credentials are rejected", () => {
  for (const credential of [
    undefined,
    42,
    "",
    "mock-google.",
    "mock-google.%%%",
    "mock-google." + encode({ name: "No email" }),
    "other." + encode({ email: "a@b.co" }),
  ])
    assert.equal(readMockCredential(credential), null);
});

test("Google ID tokens are decoded only when the email is verified", () => {
  const token = (payload: object) =>
    [encode({ alg: "RS256" }), encode(payload), "signature"].join(".");
  assert.deepEqual(
    readUnverifiedIdToken(
      token({
        sub: "1",
        email: "ana@gmail.com",
        email_verified: true,
        name: "Ana",
      }),
    ),
    { sub: "1", email: "ana@gmail.com", name: "Ana" },
  );
  assert.equal(
    readUnverifiedIdToken(
      token({ email: "ana@gmail.com", email_verified: false }),
    ),
    null,
  );
  assert.equal(readUnverifiedIdToken("not-a-jwt"), null);
});

test("Google profile picture is used only for the matching verified account", () => {
  const token = (payload: object) =>
    [encode({ alg: "RS256" }), encode(payload), "signature"].join(".");
  const credential = token({
    sub: "1",
    email: "ana@gmail.com",
    email_verified: true,
    name: "Ana",
    picture: "https://lh3.googleusercontent.com/a/avatar",
  });
  assert.equal(
    profilePictureForEmail(credential, "ANA@gmail.com"),
    "https://lh3.googleusercontent.com/a/avatar",
  );
  assert.equal(profilePictureForEmail(credential, "other@gmail.com"), null);
  assert.equal(profilePictureForEmail(null, "ana@gmail.com"), null);
  assert.equal(
    profilePictureForEmail(
      token({ ...readUnverifiedIdToken(credential), email_verified: false }),
      "ana@gmail.com",
    ),
    null,
  );
  assert.equal(
    profilePictureForEmail(
      token({
        email: "ana@gmail.com",
        email_verified: true,
        picture: "javascript:alert(1)",
      }),
      "ana@gmail.com",
    ),
    null,
  );
});
