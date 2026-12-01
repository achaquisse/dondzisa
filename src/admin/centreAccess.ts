import { api } from "../data/api.ts";

/**
 * A platform administrator's access to a centre, in which they act as its
 * Gestor principal. The server holds the access (and its expiry); the browser
 * keeps a copy to show the banner and to come back to the administration.
 */
export type CentreAccess = {
  centre_id: string;
  centre_name: string;
  expires_at: string;
};

export const CENTRE_ACCESS_STORAGE_KEY = "omni_admin_access_v1";

export function readCentreAccess(): CentreAccess | null {
  try {
    const value = JSON.parse(
      localStorage.getItem(CENTRE_ACCESS_STORAGE_KEY) || "null",
    );
    return value && typeof value.centre_id === "string" ? value : null;
  } catch {
    return null;
  }
}

function writeCentreAccess(access: CentreAccess | null) {
  try {
    if (access)
      localStorage.setItem(CENTRE_ACCESS_STORAGE_KEY, JSON.stringify(access));
    else localStorage.removeItem(CENTRE_ACCESS_STORAGE_KEY);
  } catch {}
}

/** Whether the administrator is accessing `centre` (and it has not expired). */
export function isAccessingCentre(centre: string | null | undefined) {
  const access = readCentreAccess();
  return (
    !!access &&
    !!centre &&
    access.centre_id === centre &&
    Date.parse(access.expires_at) > Date.now()
  );
}

/**
 * Starts the access to `centre` and opens the app in it, as its Gestor
 * principal (a full page load, so nothing of the previous centre is kept).
 */
export async function enterCentre(
  centre: { id: string; name: string; city?: string },
  user: { id: string; name: string; email: string },
) {
  const response = await api.post<{ centre_id: string; expires_at: string }>(
    `/admin/centres/${encodeURIComponent(centre.id)}/access`,
  );
  writeCentreAccess({
    centre_id: centre.id,
    centre_name: centre.name,
    expires_at: response.data.expires_at,
  });
  try {
    localStorage.setItem(
      "omni_auth_v1",
      JSON.stringify({
        pendingLogin: {
          user,
          centre: {
            slug: centre.id,
            name: centre.name,
            city: centre.city ?? "",
            role: "gestor",
          },
          admin: true,
        },
      }),
    );
  } catch {}
  window.location.assign("/dashboard");
}

/** Ends the access and goes back to the administration area. */
export async function leaveCentre() {
  try {
    await api.delete("/admin/access");
  } finally {
    writeCentreAccess(null);
    try {
      localStorage.setItem("omni_auth_v1", JSON.stringify({ admin: true }));
    } catch {}
    window.location.assign("/administrator");
  }
}

/**
 * Ends an access, if any, while the session is still signed in (on sign-out),
 * without leaving the page. Failures are ignored: the access expires anyway.
 */
export async function endCentreAccessQuietly() {
  if (!readCentreAccess()) return;
  writeCentreAccess(null);
  try {
    await api.delete("/admin/access");
  } catch {}
}
