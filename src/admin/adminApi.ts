import {
  api,
  emailInvitation,
  fetchListPage,
  saveMessagingCredentials,
} from "../data/api.ts";
import type { ListPage, ListParams } from "../data/api.ts";
import type { AdminCentre, CentreManager } from "../data/administration.ts";
import type {
  CredentialStatus,
  CredentialsStatus,
  ReceiptSenders,
} from "../data/receiptDelivery.ts";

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
  status: "active" | "archived";
  /** The complete list of Gestores principais; left out, they do not change. */
  managers?: { email: string; name: string }[];
};

export async function fetchAdminCentres(): Promise<AdminCentre[]> {
  const response = await api.get<{ items: AdminCentre[] }>("/admin/centres");
  return response.data.items;
}

const OPTIONAL = ["address", "tax_id", "phone", "email"] as const;

function centreBody(input: CentreInput, base: Record<string, unknown> = {}) {
  const {
    managers: _managers,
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
    status: input.status,
    ...(input.managers ? { managers: input.managers } : {}),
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
  const { managers: _managers, member_count: _count, ...centre } = current;
  const response = await api.put<AdminCentre>(
    `/admin/centres/${encodeURIComponent(current.id)}`,
    { ...centre, status },
  );
  return response.data;
}

/** Emails the pending invitation of a Gestor principal. */
export const emailManager = (centre: string, manager: CentreManager) =>
  emailInvitation(
    `/admin/centres/${encodeURIComponent(centre)}/invitations/${encodeURIComponent(manager.invitation_id ?? "")}/email`,
  );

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

/** The direct delivery of a centre's receipts, as administrators set it up. */
export type ReceiptDeliveryAdmin = ReceiptSenders & {
  credentials: CredentialsStatus;
};

const deliveryPath = (centre: string) =>
  `/admin/centres/${encodeURIComponent(centre)}/receipt-delivery`;

export async function fetchReceiptDelivery(
  centre: string,
): Promise<ReceiptDeliveryAdmin> {
  const response = await api.get<ReceiptDeliveryAdmin>(deliveryPath(centre));
  return response.data;
}

/** Saves the sender address and number ("" removes one and its channel). */
export async function saveReceiptSenders(
  centre: string,
  senders: ReceiptSenders,
): Promise<ReceiptDeliveryAdmin> {
  const response = await api.put<ReceiptDeliveryAdmin>(
    deliveryPath(centre),
    senders,
  );
  return response.data;
}

/** Saves (or, with null, removes) a provider's credentials for a centre. */
export async function saveCentreCredentials(
  centre: string,
  provider: string,
  values: Record<string, string> | null,
): Promise<CredentialStatus> {
  return saveMessagingCredentials(
    `${deliveryPath(centre)}/credentials/${encodeURIComponent(provider)}`,
    values,
  );
}
