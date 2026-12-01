import { api, fetchListPage } from "../data/api.ts";
import type { ListPage, ListParams } from "../data/api.ts";
import type { AdminCentre } from "../data/administration.ts";

export type { AdminCentre, CentreManager } from "../data/administration.ts";

/** Centre fields edited in the administration area (wire names). */
export type CentreInput = {
  id: string;
  name: string;
  city: string;
  plan: string;
  address: string;
  tax_id: string;
  phone: string;
  email: string;
  enrolment_fee: number;
  status: "active" | "archived";
  manager_email?: string;
  manager_name?: string;
};

export async function fetchAdminCentres(): Promise<AdminCentre[]> {
  const response = await api.get<{ items: AdminCentre[] }>("/admin/centres");
  return response.data.items;
}

const OPTIONAL = ["address", "tax_id", "phone", "email"] as const;

function centreBody(input: CentreInput, base: Record<string, unknown> = {}) {
  const {
    manager: _manager,
    member_count: _count,
    ...kept
  } = base as Record<string, unknown>;
  // Optional text fields are left out when empty (the API rejects null).
  const optional: Record<string, string> = {};
  for (const key of OPTIONAL) {
    delete kept[key];
    if (input[key].trim()) optional[key] = input[key].trim();
  }
  return {
    ...kept,
    ...optional,
    id: input.id,
    name: input.name.trim(),
    city: input.city.trim(),
    plan: input.plan,
    enrolment_fee: { amount: input.enrolment_fee, currency: "MZN" },
    status: input.status,
    ...(input.manager_email
      ? {
          manager_email: input.manager_email.trim().toLowerCase(),
          manager_name: input.manager_name?.trim() ?? "",
        }
      : {}),
  };
}

export async function createCentre(input: CentreInput): Promise<AdminCentre> {
  const response = await api.post<AdminCentre>(
    "/admin/centres",
    centreBody(input, { initials: initials(input.name) }),
  );
  return response.data;
}

export async function updateCentre(
  current: AdminCentre,
  input: CentreInput,
): Promise<AdminCentre> {
  const response = await api.put<AdminCentre>(
    `/admin/centres/${encodeURIComponent(current.id)}`,
    centreBody(input, current),
  );
  return response.data;
}

/** Archives or reactivates a centre, keeping everything else. */
export async function setCentreStatus(
  current: AdminCentre,
  status: "active" | "archived",
): Promise<AdminCentre> {
  const { manager: _manager, member_count: _count, ...centre } = current;
  const response = await api.put<AdminCentre>(
    `/admin/centres/${encodeURIComponent(current.id)}`,
    { ...centre, status },
  );
  return response.data;
}

export const fetchAuditPage = (params: ListParams): Promise<ListPage> =>
  fetchListPage("/admin/audit-events", params);

export const fetchSignInsPage = (params: ListParams): Promise<ListPage> =>
  fetchListPage("/sign-ins", params);

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\+/g, " mais ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}
