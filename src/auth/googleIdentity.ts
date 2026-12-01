import { googleConfig, isGoogleConfigured } from "./googleConfig.ts";
import type { GoogleConfig } from "./googleConfig.ts";

export type GoogleProfile = {
  sub: string;
  email: string;
  name: string;
  picture?: string;
};

export const MOCK_CREDENTIAL_PREFIX = "mock-google.";

export const MOCK_GOOGLE_ACCOUNTS: GoogleProfile[] = [
  {
    sub: "mock-americo",
    email: "americo@omniscience.co.mz",
    name: "Américo Chaquisse",
  },
  {
    sub: "mock-yolanda",
    email: "yolanda@omniscience.co.mz",
    name: "Yolanda Mabunda",
  },
  {
    sub: "mock-valter",
    email: "valter@omniscience.co.mz",
    name: "Valter Xirinda",
  },
  {
    sub: "mock-celeste",
    email: "celeste@omniscience.co.mz",
    name: "Celeste Muianga",
  },
  { sub: "mock-laura", email: "laura@sabermais.co.mz", name: "Laura Sitoe" },
  { sub: "mock-pedro", email: "pedro@omniscience.co.mz", name: "Pedro Langa" },
  { sub: "mock-ana", email: "ana.macamo@gmail.com", name: "Ana Macamo" },
];

const toBase64Url = (text: string) => {
  let binary = "";
  for (const byte of new TextEncoder().encode(text))
    binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

const fromBase64Url = (value: string) => {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return new TextDecoder().decode(
    Uint8Array.from(binary, (char) => char.charCodeAt(0)),
  );
};

export const MOCK_CREDENTIAL_LIFETIME_SECONDS = 3600;

export function createMockCredential(
  profile: GoogleProfile,
  issuedAt = Math.floor(Date.now() / 1000),
): string {
  return (
    MOCK_CREDENTIAL_PREFIX +
    toBase64Url(
      JSON.stringify({
        ...profile,
        iat: issuedAt,
        exp: issuedAt + MOCK_CREDENTIAL_LIFETIME_SECONDS,
      }),
    )
  );
}

export function readMockCredential(credential: unknown): GoogleProfile | null {
  if (
    typeof credential !== "string" ||
    !credential.startsWith(MOCK_CREDENTIAL_PREFIX)
  )
    return null;
  try {
    const profile = JSON.parse(
      fromBase64Url(credential.slice(MOCK_CREDENTIAL_PREFIX.length)),
    );
    if (typeof profile?.email !== "string" || !profile.email.includes("@"))
      return null;
    return {
      sub: String(profile.sub ?? ""),
      email: profile.email,
      name: String(profile.name ?? ""),
      ...(typeof profile.picture === "string" &&
      profile.picture.startsWith("https://")
        ? { picture: profile.picture }
        : {}),
    };
  } catch {
    return null;
  }
}

export function readUnverifiedIdToken(
  credential: unknown,
): GoogleProfile | null {
  if (typeof credential !== "string") return null;
  const parts = credential.split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(fromBase64Url(parts[1]));
    if (typeof payload?.email !== "string" || payload.email_verified !== true)
      return null;
    return {
      sub: String(payload.sub ?? ""),
      email: payload.email,
      name: String(payload.name ?? ""),
      ...(typeof payload.picture === "string" &&
      payload.picture.startsWith("https://")
        ? { picture: payload.picture }
        : {}),
    };
  } catch {
    return null;
  }
}

export function profilePictureForEmail(
  credential: string | null,
  email: string,
): string | null {
  const profile = readUnverifiedIdToken(credential);
  return profile?.email.toLowerCase() === email.toLowerCase()
    ? (profile.picture ?? null)
    : null;
}

type GoogleAccountsId = {
  initialize(options: Record<string, unknown>): void;
  renderButton(element: HTMLElement, options: Record<string, unknown>): void;
};

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleAccountsId } };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(src: string) {
  if (window.google?.accounts?.id) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Google Identity Services could not be loaded"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export async function renderGoogleSignInButton(
  element: HTMLElement,
  onCredential: (credential: string) => void,
  config: GoogleConfig = googleConfig,
): Promise<void> {
  if (!isGoogleConfigured(config))
    throw new Error("Google sign-in is not configured (VITE_GOOGLE_CLIENT_ID)");
  await loadGoogleScript(config.scriptUrl);
  const accounts = window.google?.accounts?.id;
  if (!accounts) throw new Error("Google Identity Services is unavailable");
  accounts.initialize({
    client_id: config.clientId,
    ...(config.hostedDomain ? { hd: config.hostedDomain } : {}),
    use_fedcm_for_button: true,
    callback: (response: { credential?: string }) => {
      if (response.credential) onCredential(response.credential);
    },
  });
  accounts.renderButton(element, {
    type: "standard",
    theme: "outline",
    size: "large",
    shape: "pill",
    text: "continue_with",
    width: Math.min(element.clientWidth || 400, 400),
  });
}
