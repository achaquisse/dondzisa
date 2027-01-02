/**
 * "mock": demo account picker. "real": Google Identity Services in the page.
 * "supabase": Supabase Auth redirects to Google and back.
 */
export type GoogleAuthMode = "mock" | "real" | "supabase";

export type GoogleConfig = {
  mode: GoogleAuthMode;
  clientId: string;
  hostedDomain: string;
  scriptUrl: string;
};

type Env = Record<string, string | boolean | undefined>;

export const GOOGLE_CLIENT_ID_PLACEHOLDER =
  "YOUR_GOOGLE_OAUTH_CLIENT_ID.apps.googleusercontent.com";

export function readGoogleConfig(
  env: Env = import.meta.env ?? {},
): GoogleConfig {
  const text = (key: string) => {
    const value = env[key];
    return typeof value === "string" ? value.trim() : "";
  };
  const mode = text("VITE_GOOGLE_AUTH_MODE");
  return {
    mode: mode === "real" || mode === "supabase" ? mode : "mock",
    clientId: text("VITE_GOOGLE_CLIENT_ID") || GOOGLE_CLIENT_ID_PLACEHOLDER,
    hostedDomain: text("VITE_GOOGLE_HOSTED_DOMAIN"),
    scriptUrl:
      text("VITE_GOOGLE_GSI_SCRIPT_URL") ||
      "https://accounts.google.com/gsi/client",
  };
}

export function isGoogleConfigured(config: GoogleConfig) {
  return (
    config.mode !== "real" ||
    (!!config.clientId && config.clientId !== GOOGLE_CLIENT_ID_PLACEHOLDER)
  );
}

export const googleConfig = readGoogleConfig();
