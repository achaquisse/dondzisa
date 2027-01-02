export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type AuthCentre = {
  slug: string;
  name: string;
  city: string;
  role: string;
};

export type GoogleSignInResult =
  | {
      status: "ok";
      user: AuthUser;
      centres: AuthCentre[];
      admin?: boolean;
      /** The centre the user was last in, on any device. */
      lastCentre?: string | null;
    }
  | { status: "not_associated"; email: string };

type UserRecord = {
  id: string;
  name: string;
  email: string;
  status?: string;
  cen?: Record<string, string>;
};

type TenantRecord = {
  slug?: string;
  name: string;
  city?: string;
  status?: string;
};

export const normaliseEmail = (email: string) => email.trim().toLowerCase();

export function resolveAssociation(
  email: string,
  data: {
    records: { tenants: TenantRecord[] };
    admin: { users: UserRecord[] };
  },
): GoogleSignInResult {
  const wanted = normaliseEmail(email);
  const user = data.admin.users.find(
    (candidate) => normaliseEmail(candidate.email) === wanted,
  );
  const notAssociated = { status: "not_associated", email: wanted } as const;
  if (!user || user.status !== "active") return notAssociated;
  const centres = Object.entries(user.cen || {}).flatMap(([slug, role]) => {
    const tenant = data.records.tenants.find((item) => item.slug === slug);
    return tenant && tenant.status !== "archived"
      ? [{ slug, name: tenant.name, city: tenant.city || "", role }]
      : [];
  });
  if (!centres.length) return notAssociated;
  return {
    status: "ok",
    user: { id: user.id, name: user.name, email: user.email },
    centres,
  };
}
