// Where the user was when they left for Google; kept by this tab only.
const RETURN_PATH_KEY = "omni_return_path";

/**
 * The address Supabase returns to. It has no path because Supabase compares it
 * with the project's redirect URLs, and sends the user to the project's site
 * when none matches: with a path, "http://localhost:5173" would not match.
 * takeReturnPath() gives the path back.
 */
export function leaveForSignIn(
  location: Pick<Location, "origin" | "pathname"> = window.location,
  storage: Pick<Storage, "setItem"> = sessionStorage,
): string {
  try {
    storage.setItem(RETURN_PATH_KEY, location.pathname);
  } catch {}
  return location.origin;
}

/** The path the user left from, once; the start page when it is unknown. */
export function takeReturnPath(
  storage: Pick<Storage, "getItem" | "removeItem"> = sessionStorage,
): string {
  try {
    const path = storage.getItem(RETURN_PATH_KEY) ?? "";
    storage.removeItem(RETURN_PATH_KEY);
    return /^\/(?!\/)/.test(path) ? path : "/";
  } catch {
    return "/";
  }
}
