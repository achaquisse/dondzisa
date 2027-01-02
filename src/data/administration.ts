import type { WireItem } from "./resources.ts";

/**
 * Platform administration (/administrator): the wire shapes and rules shared
 * by the API servers and the administration area.
 *
 *   GET  /admin/centres          every centre with its Gestores principais
 *   POST /admin/centres          create a centre and name its managers
 *   PUT  /admin/centres/{id}     edit or archive a centre, or change its managers
 *   POST /admin/centres/{id}/invitations/{invitation}/email
 *                                email the invitation of a manager
 *   GET  /admin/audit-events     the audit trail of every centre (paged)
 *   GET  /sign-ins               sign-ins (administrators only)
 */

export type CentreManager = {
  email: string;
  name: string;
  /** "active": an existing user holds the role; "invited": a pending invitation. */
  status: "active" | "invited";
  /** The pending invitation, and when it was last emailed (if ever). */
  invitation_id?: string;
  emailed_at?: string;
};

export type AdminCentre = WireItem & {
  name: string;
  status?: string;
  /** Every Gestor principal: users with the role, then pending invitations. */
  managers: CentreManager[];
  member_count: number;
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The most managers a request may name for one centre. */
export const MAX_CENTRE_MANAGERS = 20;

/** The Gestores principais of each centre: users with the role, then pending invitations. */
export function centreManagers(
  users: WireItem[],
  invitations: WireItem[],
): Map<string, CentreManager[]> {
  const managers = new Map<string, CentreManager[]>();
  const add = (centre: string, manager: CentreManager) => {
    const listed = managers.get(centre) ?? [];
    const email = manager.email.toLowerCase();
    if (listed.some((item) => item.email.toLowerCase() === email)) return;
    managers.set(centre, [...listed, manager]);
  };
  for (const user of users) {
    const roles = (user.centre_roles ?? {}) as Record<string, string>;
    for (const [centre, role] of Object.entries(roles))
      if (role === "gestor")
        add(centre, {
          email: String(user.email ?? ""),
          name: String(user.name ?? ""),
          status: "active",
        });
  }
  for (const invitation of invitations) {
    const centre = String(invitation.centre_id ?? "");
    if (invitation.role_id === "gestor" && centre)
      add(centre, {
        email: String(invitation.email ?? ""),
        name: String(invitation.name ?? ""),
        status: "invited",
        invitation_id: String(invitation.id),
        ...(invitation.emailed_at
          ? { emailed_at: String(invitation.emailed_at) }
          : {}),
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
    managers: managers.get(centre.id) ?? [],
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
 * Splits an /admin/centres body into the centre item and `managers`, the
 * complete list of its Gestores principais. Without the list the managers stay
 * as they are; `required` demands it (centre creation). A centre always keeps
 * at least one manager.
 */
export function splitCentreBody(
  body: unknown,
  required: boolean,
):
  | { centre: Record<string, unknown>; managers: ManagerRequest[] | null }
  | { error: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body))
    return { error: "The request body must be a JSON object." };
  const {
    managers: rawManagers,
    member_count: _count,
    ...centre
  } = body as Record<string, unknown>;
  if (rawManagers === undefined && !required) return { centre, managers: null };
  if (!Array.isArray(rawManagers) || !rawManagers.length)
    return {
      error: "managers is required: every centre needs a Gestor principal.",
    };
  if (rawManagers.length > MAX_CENTRE_MANAGERS)
    return {
      error: `managers must have at most ${MAX_CENTRE_MANAGERS} items.`,
    };
  const managers: ManagerRequest[] = [];
  for (const raw of rawManagers) {
    const { email: rawEmail, name: rawName } = (raw ?? {}) as Record<
      string,
      unknown
    >;
    const email =
      typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
    const name = typeof rawName === "string" ? rawName.trim() : "";
    if (!EMAIL_PATTERN.test(email) || email.length > 120)
      return { error: "Every manager must have a valid email address." };
    if (name.length > 80)
      return { error: "A manager's name must have at most 80 characters." };
    if (managers.some((item) => item.email === email))
      return { error: `The manager ${email} is listed twice.` };
    managers.push({ email, name });
  }
  return { centre, managers };
}
