import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { AxiosError, AxiosHeaders } from "axios";
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import { api, setSessionBridge } from "../api.ts";
import { readMockCredential } from "../../auth/googleIdentity.ts";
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
      throw new AxiosError(message, AxiosError.ERR_NETWORK, config);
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
 * sign in to the seeded demo account with the development password.
 */
export function installSupabaseBackend(
  config: SupabaseConfig = readSupabaseConfig(),
): SupabaseClient {
  const client = createClient(config.url, config.key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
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
  setSessionBridge({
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
