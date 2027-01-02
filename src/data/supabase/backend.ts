import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AxiosError, AxiosHeaders } from "axios";
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import { api, setSessionBridge } from "../api.ts";
import { googleConfig } from "../../auth/googleConfig.ts";
import { readMockCredential } from "../../auth/googleIdentity.ts";
import { leaveForSignIn, takeReturnPath } from "../../auth/returnPath.ts";
import { createSupabaseServer, NetworkError } from "./server.ts";
import type { SupabaseServer } from "./server.ts";

export type SupabaseConfig = {
  url: string;
  key: string;
  /** Password of the seeded demo accounts, for the development sign-in picker. */
  devPassword?: string;
};

export function readSupabaseConfig(
  env: Record<string, unknown> = import.meta.env ?? {},
): SupabaseConfig {
  const text = (key: string) =>
    typeof env[key] === "string" ? (env[key] as string).trim() : "";
  const url = text("VITE_SUPABASE_URL");
  const key =
    text("VITE_SUPABASE_PUBLISHABLE_KEY") || text("VITE_SUPABASE_ANON_KEY");
  if (!url || !key)
    throw new Error(
      "VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY must be set (see .env.example).",
    );
  return {
    url,
    key,
    devPassword: text("VITE_SUPABASE_DEV_PASSWORD") || undefined,
  };
}

/** Whether Supabase Auth has just sent the browser back from Google. */
export function isAuthRedirect(href: string): boolean {
  const url = new URL(href);
  const hash = new URLSearchParams(url.hash.slice(1));
  return (
    url.searchParams.has("code") ||
    url.searchParams.has("error_description") ||
    hash.has("error_description")
  );
}

/**
 * The client ignores a one-time code it has no verifier for (the sign-in was
 * started in another browser or address), which leaves nobody signed in.
 */
async function unfinishedSignIn(client: SupabaseClient) {
  const { data, error } = await client.auth.getSession();
  if (error || data.session) return error;
  return Object.assign(
    new Error("The sign-in was not started in this browser and address."),
    { code: "pkce_code_verifier_not_found" },
  );
}

/** An axios adapter that answers API requests from the Supabase server. */
export function createSupabaseAdapter(server: SupabaseServer): AxiosAdapter {
  return async (config: InternalAxiosRequestConfig) => {
    let result;
    try {
      result = await server.handle({
        method: config.method ?? "GET",
        url: config.url ?? "",
        params: config.params,
        headers: AxiosHeaders.from(config.headers).toJSON(),
        body: config.data,
      });
    } catch (cause) {
      const message =
        cause instanceof NetworkError || cause instanceof TypeError
          ? cause.message
          : String(cause);
      const failure = new AxiosError(
        message,
        // Anything else is a fault in the app, not in the connection.
        cause instanceof NetworkError || cause instanceof TypeError
          ? AxiosError.ERR_NETWORK
          : AxiosError.ERR_BAD_RESPONSE,
        config,
      );
      failure.cause = cause as Error;
      throw failure;
    }
    const response = {
      data: result.body ?? "",
      status: result.status,
      statusText: "",
      headers: new AxiosHeaders(result.headers ?? {}),
      config,
    };
    const valid =
      config.validateStatus ?? ((status) => status >= 200 && status < 300);
    if (!valid(result.status))
      throw new AxiosError(
        `Request failed with status code ${result.status}`,
        result.status >= 500
          ? AxiosError.ERR_BAD_RESPONSE
          : AxiosError.ERR_BAD_REQUEST,
        config,
        undefined,
        response,
      );
    return response;
  };
}

/**
 * Sends every API request to Supabase and signs in through Supabase Auth:
 * Google ID tokens go to signInWithIdToken, development picker credentials
 * sign in to the seeded demo account with the development password. With
 * VITE_GOOGLE_AUTH_MODE=supabase, Supabase redirects to Google instead.
 * Resolves once a returning redirect, if any, has been processed.
 */
export async function installSupabaseBackend(
  config: SupabaseConfig = readSupabaseConfig(),
): Promise<SupabaseClient> {
  const returning =
    googleConfig.mode === "supabase" && isAuthRedirect(window.location.href);
  const client = createClient(config.url, config.key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      flowType: "pkce",
      detectSessionInUrl: googleConfig.mode === "supabase",
      storageKey: "omni_supabase_auth",
    },
  });
  const server = createSupabaseServer(client);
  api.defaults.adapter = createSupabaseAdapter(server);
  client.auth.onAuthStateChange((event) => {
    if (
      event === "SIGNED_IN" ||
      event === "SIGNED_OUT" ||
      event === "USER_UPDATED"
    )
      server.reset();
  });
  let redirectResult: Promise<void> | undefined;
  if (returning) {
    // The client exchanges the code while it initialises. Wait for it, so the
    // router starts from the address the user left, without the one-time code.
    const { error: refused } = await client.auth.initialize();
    const error = refused ?? (await unfinishedSignIn(client));
    window.history.replaceState(window.history.state, "", takeReturnPath());
    redirectResult = error ? Promise.reject(error) : Promise.resolve();
    // Reported when the sign-in screen reads it.
    redirectResult.catch(() => {});
  }
  setSessionBridge({
    redirectResult,
    async startRedirect() {
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: leaveForSignIn(),
          queryParams: {
            prompt: "select_account",
            ...(googleConfig.hostedDomain
              ? { hd: googleConfig.hostedDomain }
              : {}),
          },
        },
      });
      if (error) throw error;
    },
    async signIn(credential) {
      const demo = readMockCredential(credential);
      const { error } = demo
        ? await client.auth.signInWithPassword({
            email: demo.email,
            password: config.devPassword ?? "",
          })
        : await client.auth.signInWithIdToken({
            provider: "google",
            token: credential,
          });
      server.reset();
      if (error) throw error;
    },
    async signOut() {
      server.reset();
      await client.auth.signOut({ scope: "local" });
    },
  });
  return client;
}
