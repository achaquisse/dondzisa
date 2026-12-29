import axios from "axios";
import {
  assemble,
  CENTRE_COLLECTIONS,
  collectionPath,
  isPreloaded,
  ORGANISATION_COLLECTIONS,
} from "./resources.ts";
import type {
  Collection,
  ManagementData,
  WireData,
  WireItem,
  WriteOperation,
} from "./resources.ts";
import type { ScanRequest, ScanResult } from "./documentScan.ts";
import type {
  CredentialStatus,
  CredentialsStatus,
  ReceiptDeliveryRequest,
  ReceiptDeliveryResult,
} from "./receiptDelivery.ts";
import type { GoogleSignInResult } from "../auth/association.ts";
import { readAccessToken, writeAccessToken } from "../auth/session.ts";

export type { ManagementData, ScanRequest, ScanResult, WriteOperation };

export const PROBLEM_USER_NOT_ASSOCIATED = "/problems/user-not-associated";

const SELF_PATH = "/users/self";

const PAGE_LIMIT = 500;

export class ApiError extends Error {
  status: number | null;
  retryable: boolean;
  type: string | null;
  details: Record<string, unknown>;

  constructor(
    message: string,
    status: number | null = null,
    details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
    this.type = typeof details.type === "string" ? details.type : null;
    this.retryable =
      status === null || status === 408 || status === 429 || status >= 500;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as Record<string, unknown> | undefined;
    const problem = body && typeof body === "object" ? body : {};
    const message =
      typeof problem.detail === "string"
        ? problem.detail
        : typeof problem.title === "string"
          ? problem.title
          : error.message;
    return new ApiError(message, error.response?.status ?? null, problem);
  }
  return new ApiError(error instanceof Error ? error.message : String(error));
}

let accessToken: string | null = readAccessToken();

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token: string | null) {
  accessToken = token;
  writeAccessToken(token);
}

const unauthorizedListeners = new Set<() => void>();

export function onUnauthorized(listener: () => void) {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export const api = axios.create({
  baseURL: import.meta.env?.VITE_API_BASE_URL ?? "/api",
  timeout: 15_000,
  headers: { Accept: "application/json, application/problem+json" },
});

api.interceptors.request.use((config) => {
  config.headers.set("X-Flow-ID", crypto.randomUUID());
  if (accessToken && !config.headers.has("Authorization"))
    config.headers.set("Authorization", `Bearer ${accessToken}`);
  return config;
});

api.interceptors.response.use(undefined, (cause) => {
  const error = toApiError(cause);
  if (error.status === 401 && cause?.config?.url !== SELF_PATH)
    unauthorizedListeners.forEach((listener) => listener());
  return Promise.reject(error);
});

/**
 * Connects sign-in to an authentication provider. Without a bridge the Google
 * credential itself is the bearer token (mock API); with Supabase the bridge
 * exchanges it for a Supabase session that the API adapter uses.
 */
export type SessionBridge = {
  signIn(credential: string): Promise<void>;
  signOut(): Promise<void> | void;
};

let sessionBridge: SessionBridge | null = null;

export function setSessionBridge(bridge: SessionBridge | null) {
  sessionBridge = bridge;
}

const SESSION_MARKER = "session";

type SelfResponse = {
  id: string;
  name: string;
  email: string;
  /** A platform administrator (may reach /administrator, even without centres). */
  admin?: boolean;
  centres: { id: string; name: string; city?: string; role: string }[];
  /** A platform administrator's current access to a centre. */
  access?: { centre_id: string; centre_name: string; expires_at: string };
};

export async function signInWithGoogle(
  credential: string,
): Promise<GoogleSignInResult> {
  try {
    if (sessionBridge)
      await sessionBridge.signIn(credential).catch((cause) => {
        throw new ApiError(
          cause instanceof Error ? cause.message : String(cause),
          401,
        );
      });
    const response = await api.get<SelfResponse>(SELF_PATH, {
      headers: { Authorization: `Bearer ${credential}` },
    });
    const body = response.data;
    if (
      !body?.email ||
      !Array.isArray(body.centres) ||
      (!body.centres.length && body.admin !== true)
    )
      throw new ApiError("Unexpected response: invalid user payload");
    setAccessToken(sessionBridge ? SESSION_MARKER : credential);
    return {
      status: "ok",
      user: { id: body.id, name: body.name, email: body.email },
      admin: body.admin === true,
      centres: body.centres.map((centre) => ({
        slug: centre.id,
        name: centre.name,
        city: centre.city ?? "",
        role: centre.role,
      })),
    };
  } catch (error) {
    if (
      error instanceof ApiError &&
      error.status === 403 &&
      error.type === PROBLEM_USER_NOT_ASSOCIATED
    ) {
      void sessionBridge?.signOut();
      return {
        status: "not_associated",
        email: String(error.details.email ?? ""),
      };
    }
    if (sessionBridge) void sessionBridge.signOut();
    throw error;
  }
}

export function signOut() {
  setAccessToken(null);
  void sessionBridge?.signOut();
}

export async function fetchCollection(path: string): Promise<WireItem[]> {
  const items: WireItem[] = [];
  let url: string | undefined = path;
  let params: Record<string, number> | undefined = { limit: PAGE_LIMIT };
  while (url) {
    const response = await api.get(url, { params });
    const page = response.data;
    if (!page || !Array.isArray(page.items))
      throw new ApiError(`Unexpected response: invalid page for ${path}`);
    items.push(...page.items);
    url = typeof page.next === "string" ? page.next : undefined;
    params = undefined;
  }
  return items;
}

export type ListParams = Record<
  string,
  string | number | boolean | readonly string[] | null | undefined
>;

export type ListPage = { items: WireItem[]; total: number; offset: number };

export async function fetchResource(
  path: string,
  params: ListParams = {},
): Promise<Record<string, unknown>> {
  const response = await api.get(path, {
    params: serializeListParams(params),
  });
  const body = response.data;
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new ApiError(`Unexpected response: invalid resource for ${path}`);
  return body;
}

export async function scanDocument(
  path: string,
  request: ScanRequest,
): Promise<ScanResult> {
  const response = await api.post<ScanResult>(path, request, {
    timeout: 60_000,
  });
  const body = response.data;
  if (!body || typeof body !== "object" || !body.fields)
    throw new ApiError(`Unexpected response: invalid scan for ${path}`);
  return body;
}

/** Sends a receipt directly by email or WhatsApp (POST /receipt-deliveries). */
export async function sendReceipt(
  path: string,
  request: ReceiptDeliveryRequest,
): Promise<ReceiptDeliveryResult> {
  const response = await api.post<ReceiptDeliveryResult>(path, request, {
    timeout: 60_000,
  });
  const body = response.data;
  if (!body || typeof body !== "object" || body.status !== "sent")
    throw new ApiError(`Unexpected response: invalid delivery for ${path}`);
  return body;
}

/** Which provider credentials the centre has (never the secrets). */
export async function fetchMessagingCredentials(
  path: string,
): Promise<CredentialsStatus> {
  const response = await api.get<CredentialsStatus>(path);
  const body = response.data;
  if (!body || typeof body !== "object" || !body.resend || !body.twilio)
    throw new ApiError(`Unexpected response: invalid credentials for ${path}`);
  return body;
}

/** Saves (or, with `null`, removes) one provider's credentials. */
export async function saveMessagingCredentials(
  path: string,
  values: Record<string, string> | null,
): Promise<CredentialStatus> {
  const response = values
    ? await api.put<CredentialStatus>(path, values)
    : await api.delete<CredentialStatus>(path);
  return response.data ?? { configured: false, hint: "", updated_at: null };
}

export function serializeListParams(params: ListParams) {
  const query: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    query[key] = Array.isArray(value) ? value.join(",") : String(value);
  }
  return query;
}

export async function fetchListPage(
  path: string,
  params: ListParams,
): Promise<ListPage> {
  const response = await api.get(path, {
    params: serializeListParams(params),
  });
  const page = response.data;
  if (!page || !Array.isArray(page.items) || typeof page.total !== "number")
    throw new ApiError(`Unexpected response: invalid page for ${path}`);
  return {
    items: page.items,
    total: page.total,
    offset: typeof page.offset === "number" ? page.offset : 0,
  };
}

export type CentreData = { centre: string; data: ManagementData };

/** Thrown when the signed-in account has no centre (platform administrators). */
export const NO_CENTRE = "Unexpected response: no accessible centre";

/** The signed-in account as GET /users/self describes it. */
export async function fetchSelf(): Promise<SelfResponse> {
  const response = await api.get<SelfResponse>(SELF_PATH);
  return response.data;
}

const screenCollections: Record<string, readonly string[]> = {
  dash: ["students"],
  students: [
    "students",
    "student-enrollments",
    "student-documents",
    "grade-entries",
    "exam-grades",
    "continuous-assessments",
    "paid-charges",
    "charge-receipts",
    "waived-charges",
    "charge-discounts",
    "payment-reversals",
    "receipt-counters",
  ],
  // Turmas: classes with their students, attendance, grades and certificates.
  courses: [
    "students",
    // Who is (or was) enrolled in each class, including finished ones.
    "student-enrollments",
    "rooms",
    "class-cancellations",
    "attendance-marks",
    "grade-entries",
    "exam-grades",
  ],
  payments: [
    "students",
    "student-enrollments",
    "paid-charges",
    "charge-receipts",
    "waived-charges",
    "charge-discounts",
    "payment-reversals",
    "receipt-counters",
  ],
  expenses: ["expenses", "recurring-expenses"],
  // The Despesas report is computed from the expense records.
  reports: ["expenses", "recurring-expenses"],
  settings: ["user-invitations", "rooms"],
};

export function collectionsForScreen(screen: string): readonly string[] {
  return [
    "centres",
    "courses",
    "classes",
    "users",
    "roles",
    // The enrolment wizard, open from any screen, reads the centre settings
    // and does not offer cancelled classes.
    "centre-settings",
    "class-cancellations",
    ...(screenCollections[screen] ?? screenCollections.dash),
  ];
}

/** Collections whose failure to load does not prevent the app from opening. */
const OPTIONAL_COLLECTIONS: ReadonlySet<string> = new Set(["centre-settings"]);

export async function fetchManagementData(
  centre: string | null = null,
  screen = "dash",
  loadCollection: (
    collection: Collection,
    centre: string,
  ) => Promise<WireItem[]> = (collection, selected) =>
    fetchCollection(collectionPath(collection, selected)),
): Promise<CentreData> {
  const needed = new Set(collectionsForScreen(screen));
  const organisationCollections = ORGANISATION_COLLECTIONS.filter(
    (collection) => isPreloaded(collection) && needed.has(collection.name),
  );
  const centreCollections = CENTRE_COLLECTIONS.filter(
    (collection) => isPreloaded(collection) && needed.has(collection.name),
  );
  const organisation = await Promise.all(
    organisationCollections.map((collection) => loadCollection(collection, "")),
  );
  const wire: WireData = Object.fromEntries(
    organisationCollections.map((collection, index) => [
      collection.name,
      organisation[index],
    ]),
  );
  let selected = centre;
  if (selected === null) {
    const self = await api.get<SelfResponse>(SELF_PATH);
    selected = self.data?.centres?.[0]?.id ?? null;
    if (selected === null) throw new ApiError(NO_CENTRE);
  }
  const scoped = await Promise.all(
    centreCollections.map((collection) =>
      OPTIONAL_COLLECTIONS.has(collection.name)
        ? // Preferences fall back to their defaults when they cannot be read
          // (for example before the database migration that adds them).
          loadCollection(collection, selected).catch(() => [])
        : loadCollection(collection, selected),
    ),
  );
  centreCollections.forEach((collection, index) => {
    wire[collection.name] = scoped[index];
  });
  return { centre: selected, data: assemble(wire) };
}

export async function applyOperation(
  operation: WriteOperation,
): Promise<WireItem | null> {
  if (operation.method === "POST") {
    try {
      const response = await api.post<WireItem>(
        operation.target,
        operation.body,
        { headers: { "Idempotency-Key": operation.idempotencyKey } },
      );
      return response.data;
    } catch (cause) {
      if (operation.localId || toApiError(cause).status !== 409) throw cause;
      const response = await api.put<WireItem>(operation.path, operation.body);
      return response.data;
    }
  }
  if (operation.method === "PUT") {
    if ("kind" in operation && operation.kind === "image") {
      await api.put(operation.path, operation.body);
      return null;
    }
    const response = await api.put<WireItem>(operation.path, operation.body);
    return response.data;
  }
  try {
    await api.delete(operation.path);
  } catch (cause) {
    if (toApiError(cause).status !== 404) throw cause;
  }
  return null;
}
