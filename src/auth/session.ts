import { normaliseEmail } from "./association.ts";
import type { AuthCentre } from "./association.ts";

export const LAST_CENTRE_STORAGE_KEY = "omni_last_centre_v1";

type KeyValueStorage = Pick<Storage, "getItem" | "setItem">;

const browserStorage = (): KeyValueStorage | undefined =>
  typeof localStorage === "undefined" ? undefined : localStorage;

function readAll(storage: KeyValueStorage | undefined): Record<string, string> {
  try {
    const value = JSON.parse(
      storage?.getItem(LAST_CENTRE_STORAGE_KEY) ?? "null",
    );
    return value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};
  } catch {
    return {};
  }
}

export function readLastCentre(
  email: string,
  storage: KeyValueStorage | undefined = browserStorage(),
): string | null {
  const slug = readAll(storage)[normaliseEmail(email)];
  return typeof slug === "string" ? slug : null;
}

export function writeLastCentre(
  email: string,
  slug: string,
  storage: KeyValueStorage | undefined = browserStorage(),
) {
  if (!email || !slug) return;
  try {
    storage?.setItem(
      LAST_CENTRE_STORAGE_KEY,
      JSON.stringify({ ...readAll(storage), [normaliseEmail(email)]: slug }),
    );
  } catch {}
}

export const ACCESS_TOKEN_STORAGE_KEY = "omni_access_token_v1";

export function readAccessToken(
  storage: KeyValueStorage | undefined = browserStorage(),
): string | null {
  try {
    return storage?.getItem(ACCESS_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function writeAccessToken(
  token: string | null,
  storage:
    | (KeyValueStorage & Pick<Storage, "removeItem">)
    | undefined = browserStorage() as Storage | undefined,
) {
  try {
    if (token) storage?.setItem(ACCESS_TOKEN_STORAGE_KEY, token);
    else storage?.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  } catch {}
}

export function pickCentre(
  centres: AuthCentre[],
  lastSlug: string | null,
): AuthCentre | null {
  return (
    centres.find((centre) => centre.slug === lastSlug) ?? centres[0] ?? null
  );
}

export function appRoleFor(centreRole: string) {
  return centreRole === "professor" ? "prof" : "gestor";
}
