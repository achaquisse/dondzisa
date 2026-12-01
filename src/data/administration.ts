import type { WireItem } from "./resources.ts";

/**
 * Platform administration (/administrator): the wire shapes and rules shared
 * by the API servers and the administration area.
 *
 *   GET  /admin/centres          every centre with its Gestor principal
 *   POST /admin/centres          create a centre and name its Gestor principal
 *   PUT  /admin/centres/{id}     edit or archive a centre, or change its manager
 *   GET  /admin/audit-events     the audit trail of every centre (paged)
 *   GET  /sign-ins               sign-ins (administrators only)
 */

export type CentreManager = {
  email: string;
  name: string;
  /** "active": an existing user holds the role; "invited": a pending invitation. */
  status: "active" | "invited";
};

export type AdminCentre = WireItem & {
  name: string;
  status?: string;
  manager: CentreManager | null;
  member_count: number;
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The Gestor principal of each centre: a user with the role, else a pending invitation. */
export function centreManagers(
  users: WireItem[],
  invitations: WireItem[],
): Map<string, CentreManager> {
  const managers = new Map<string, CentreManager>();
  for (const user of users) {
    const roles = (user.centre_roles ?? {}) as Record<string, string>;
    for (const [centre, role] of Object.entries(roles))
      if (role === "gestor" && !managers.has(centre))
        managers.set(centre, {
          email: String(user.email ?? ""),
          name: String(user.name ?? ""),
          status: "active",
        });
  }
  for (const invitation of invitations) {
    const centre = String(invitation.centre_id ?? "");
    if (invitation.role_id === "gestor" && centre && !managers.has(centre))
      managers.set(centre, {
        email: String(invitation.email ?? ""),
        name: String(invitation.name ?? ""),
        status: "invited",
      });
  }
  return managers;
}

export function adminCentres(
  centres: WireItem[],
  users: WireItem[],
  invitations: WireItem[],
): AdminCentre[] {
  const managers = centreManagers(users, invitations);
  return centres.map((centre) => ({
    ...centre,
    name: String(centre.name ?? ""),
    manager: managers.get(centre.id) ?? null,
    member_count: users.filter(
      (user) =>
        user.status !== "suspended" &&
        Object.hasOwn(
          (user.centre_roles ?? {}) as Record<string, string>,
          centre.id,
        ),
    ).length,
  }));
}

export type ManagerRequest = { email: string; name: string };

/**
 * Splits an /admin/centres body into the centre item and the requested
 * Gestor principal. `required` demands a manager (centre creation).
 */
export function splitCentreBody(
  body: unknown,
  required: boolean,
):
  | { centre: Record<string, unknown>; manager: ManagerRequest | null }
  | { error: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body))
    return { error: "The request body must be a JSON object." };
  const {
    manager_email: rawEmail,
    manager_name: rawName,
    manager: _manager,
    member_count: _count,
    ...centre
  } = body as Record<string, unknown>;
  const email =
    typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  const name = typeof rawName === "string" ? rawName.trim() : "";
  if (!email) {
    if (required)
      return {
        error:
          "manager_email is required: every centre needs a Gestor principal.",
      };
    return { centre, manager: null };
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 120)
    return { error: "manager_email must be a valid email address." };
  if (name.length > 80)
    return { error: "manager_name must have at most 80 characters." };
  return { centre, manager: { email, name } };
}
