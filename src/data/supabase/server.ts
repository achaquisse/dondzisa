import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import {
  assemble,
  findCollection,
  ROLE_SCOPES,
  validateItem,
} from "../resources.ts";
import type { Collection, WireData, WireItem } from "../resources.ts";
import { attendanceHistory, LIST_VIEWS, runListView } from "../listViews.ts";
import type { ListView } from "../listViews.ts";
import { buildPage, parseListRequest } from "../listQuery.ts";
import {
  buildDashboard,
  buildReport,
  REPORT_IDS,
  reportPeriod,
} from "../insights.ts";
import type { ReportId } from "../insights.ts";
import { validateScanRequest } from "../documentScan.ts";
import {
  EMPTY_CREDENTIALS,
  validateCredentials,
  validateSenders,
  validateDeliveryRequest,
} from "../receiptDelivery.ts";
import type { ScanPage } from "../documentScan.ts";
import { countFields } from "../ocr/documentReader.ts";
import type { DocumentFields } from "../ocr/documentReader.ts";
import { academicHistory } from "../academicHistory.ts";
import { adminCentres, splitCentreBody } from "../administration.ts";
import { currentMonth } from "../today.ts";
import { findTable, fromRow, TABLES, toRow } from "./tables.ts";
import type { TableSpec } from "./tables.ts";

/**
 * Serves the Omniscience REST API (openapi.yaml) from Supabase.
 *
 * Plain collections read and write their Postgres tables directly; row level
 * security enforces centre roles. Derived resources (list views, dashboard,
 * reports, tuition charges, histories) are computed here from the rows the
 * signed-in user may read, with the same code the mock API uses.
 */

export type ServerRequest = {
  method: string;
  /** Path relative to the API root, optionally with a query string. */
  url: string;
  params?: Record<string, unknown>;
  headers?: Record<string, unknown>;
  body?: unknown;
};

export type ServerResponse = {
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
};

/** Thrown when Supabase cannot be reached; maps to a retryable network error. */
export class NetworkError extends Error {}

const PROBLEM_BASE = "/problems/";
const PROBLEMS = {
  invalidCredential: PROBLEM_BASE + "invalid-credential",
  userNotAssociated: PROBLEM_BASE + "user-not-associated",
  centreAccessDenied: PROBLEM_BASE + "centre-access-denied",
  roleNotPermitted: PROBLEM_BASE + "role-not-permitted",
  unreadableDocument: PROBLEM_BASE + "unreadable-document",
};

class Problem extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string;
  readonly extensions: Record<string, unknown>;

  constructor(
    status: number,
    title: string,
    detail: string,
    extensions: Record<string, unknown> = {},
  ) {
    super(detail);
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.extensions = extensions;
  }

  response(): ServerResponse {
    return {
      status: this.status,
      headers: { "Content-Type": "application/problem+json" },
      body: {
        ...this.extensions,
        title: this.title,
        status: this.status,
        detail: this.detail,
      },
    };
  }
}

const badRequest = (detail: string) => new Problem(400, "Bad Request", detail);
const notFound = (path: string) =>
  new Problem(404, "Not Found", `No resource found at ${path}.`);
const notAllowed = (method: string, path: string) =>
  new Problem(
    405,
    "Method Not Allowed",
    `${method} is not supported on ${path}.`,
  );

const unauthorized = (cause?: { message?: string; code?: string } | null) =>
  new Problem(
    401,
    "Invalid credential",
    ["Sign in again to continue.", cause?.message].filter(Boolean).join(" "),
    { type: PROBLEMS.invalidCredential, code: cause?.code },
  );

type SelfCentre = { id: string; name: string; city: string; role: string };
/** A platform administrator's access to a centre (see admin_start_access). */
type CentreAccess = {
  centre_id: string;
  centre_name: string;
  expires_at: string;
};

type Self = {
  id: string;
  name: string;
  email: string;
  admin: boolean;
  centres: SelfCentre[];
  /** The centre the user was last in, while they still have a role there. */
  last_centre?: string;
  access?: CentreAccess;
};

const MEDIA_BUCKET = "student-media";
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const SNAPSHOT_TTL_MS = 15_000;
const FETCH_CHUNK = 1000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const READ_ONLY = new Set(["roles", "audit-events", "sign-ins"]);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000)
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

function fromBase64(data: string): Uint8Array | null {
  try {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++)
      bytes[index] = binary.charCodeAt(index);
    return bytes;
  } catch {
    return null;
  }
}

export type DocumentReader = (
  documentType: string,
  pages: ScanPage[],
) => Promise<{ fields: DocumentFields; confidence: number }>;

/** Tesseract OCR in the browser, loaded on first use. */
const tesseractReader: DocumentReader = async (documentType, pages) => {
  const { readDocumentImages } = await import("../ocr/tesseract.ts");
  return readDocumentImages(documentType, pages);
};

export function createSupabaseServer(
  client: SupabaseClient,
  { readDocument = tesseractReader }: { readDocument?: DocumentReader } = {},
) {
  let self: Promise<Self> | null = null;
  const snapshots = new Map<string, { at: number; wire: Promise<WireData> }>();

  /** The months' recurring expenses already registered, by centre and month. */
  const recurring = new Map<string, Promise<void>>();

  const invalidate = () => snapshots.clear();

  function reset() {
    self = null;
    recurring.clear();
    invalidate();
  }

  // ------------------------------------------------------------------------
  // Supabase access
  // ------------------------------------------------------------------------

  function fail(error: PostgrestError | null, status: number): never {
    if (status === 0)
      throw new NetworkError(error?.message || "Supabase is unreachable.");
    const code = error?.code ?? "";
    const detail = [error?.message, error?.details].filter(Boolean).join(" ");
    if (status === 401 || code.startsWith("PGRST30") || code === "28000")
      throw unauthorized(error);
    // The database's own code and hint, to tell the cause of the failure.
    const origin = { code, hint: error?.hint ?? "" };
    if (code === "42501")
      throw new Problem(403, "Role not permitted", detail, {
        ...origin,
        type: PROBLEMS.roleNotPermitted,
      });
    if (code === "23505" || code === "23503")
      throw new Problem(409, "Conflict", detail, origin);
    if (code === "PGRST116" || code === "P0002")
      throw new Problem(404, "Not Found", detail, origin);
    if (code.startsWith("22") || code.startsWith("23") || code === "PGRST204")
      throw new Problem(400, "Bad Request", detail, origin);
    throw new Problem(
      status >= 400 ? status : 502,
      "Server Error",
      detail,
      origin,
    );
  }

  async function requireSession() {
    const { data, error } = await client.auth.getSession();
    // Offline, an expired session cannot be refreshed but is still valid: the
    // user stays signed in.
    if (error && isAuthRetryableFetchError(error))
      throw new NetworkError(error.message || "Supabase is unreachable.");
    if (error || !data.session) throw unauthorized(error);
    return data.session;
  }

  function loadSelf(): Promise<Self> {
    if (!self) {
      const pending = (async () => {
        const { data, error, status } = await client.rpc("session_self");
        if (error) fail(error, status);
        const body = data as Record<string, any>;
        if (body?.status === "not_associated")
          throw new Problem(
            403,
            "User not associated",
            "The account is not associated with any active learning centre.",
            { type: PROBLEMS.userNotAssociated, email: body.email ?? "" },
          );
        if (!Array.isArray(body?.centres))
          throw new Problem(502, "Bad Gateway", "Invalid session payload.");
        return {
          id: String(body.id),
          name: String(body.name ?? ""),
          email: String(body.email ?? ""),
          admin: body.admin === true,
          centres: body.centres,
          ...(body.last_centre
            ? { last_centre: String(body.last_centre) }
            : {}),
          ...(body.access ? { access: body.access } : {}),
        } as Self;
      })();
      self = pending;
      pending.catch(() => {
        if (self === pending) self = null;
      });
    }
    return self;
  }

  function scoped(spec: TableSpec, centre: string | null) {
    return (query: any) =>
      spec.scope === "centre" ? query.eq("centre_id", centre) : query;
  }

  async function fetchAll(spec: TableSpec, centre: string | null) {
    const rows: Record<string, unknown>[] = [];
    for (let from = 0; ; from += FETCH_CHUNK) {
      const query = scoped(
        spec,
        centre,
      )(client.from(spec.table).select("*"))
        .order("seq", { ascending: !spec.newestFirst })
        .range(from, from + FETCH_CHUNK - 1);
      const { data, error, status } = await query;
      if (error) fail(error, status);
      rows.push(...(data ?? []));
      if (!data || data.length < FETCH_CHUNK) break;
    }
    return rows.map((row) => fromRow(spec, row));
  }

  /**
   * Registers the month's recurring expenses, once a month for each centre
   * (the database skips those already there). Who may not register expenses
   * reads what there is, and so does everyone when this fails.
   */
  function registerRecurring(centre: string): Promise<void> {
    const key = `${centre} ${currentMonth()}`;
    const known = recurring.get(key);
    if (known) return known;
    const pending = (async () => {
      const me = await loadSelf();
      const role = me.centres.find((item) => item.id === centre)?.role ?? "";
      if (!(ROLE_SCOPES.expenses.write as readonly string[]).includes(role))
        return;
      const { error } = await client.rpc("generate_recurring_expenses", {
        p_centre: centre,
      });
      if (error) throw error;
    })().catch((cause) => {
      if (recurring.get(key) === pending) recurring.delete(key);
      console.warn("The recurring expenses were not registered.", cause);
    });
    recurring.set(key, pending);
    return pending;
  }

  /** Every collection of the organisation plus, optionally, one centre. */
  function loadWire(centre: string | null): Promise<WireData> {
    const key = centre ?? "";
    const cached = snapshots.get(key);
    if (cached && Date.now() - cached.at < SNAPSHOT_TTL_MS) return cached.wire;
    const specs = TABLES.filter(
      (spec) => spec.scope === "organisation" || centre !== null,
    );
    const load = async (spec: TableSpec) => {
      if (spec.collection === "expenses" && centre !== null)
        await registerRecurring(centre);
      return fetchAll(spec, centre);
    };
    const wire = Promise.all(specs.map(load)).then((lists) =>
      Object.fromEntries(
        specs.map((spec, index) => [spec.collection, lists[index]]),
      ),
    );
    snapshots.set(key, { at: Date.now(), wire });
    wire.catch(() => snapshots.delete(key));
    return wire;
  }

  // ------------------------------------------------------------------------
  // Authorisation (mirrors the REST API; RLS is the actual enforcement)
  // ------------------------------------------------------------------------

  async function authorise(
    resource: string,
    centre: string | null,
    write: boolean,
    method: string,
    path: string,
  ) {
    const me = await loadSelf();
    if (centre !== null && !me.centres.some((item) => item.id === centre))
      throw new Problem(
        403,
        "Centre access denied",
        `The account has no role in the learning centre "${centre}".`,
        { type: PROBLEMS.centreAccessDenied, centre_id: centre },
      );
    const permitted = ROLE_SCOPES[resource]?.[write ? "write" : "read"] ?? [];
    const roles = me.centres
      .filter((item) => centre === null || item.id === centre)
      .map((item) => item.role)
      .concat(me.admin ? ["admin"] : []);
    if (!roles.some((role) => (permitted as readonly string[]).includes(role)))
      throw new Problem(
        403,
        "Role not permitted",
        `${method} ${path} requires one of the roles: ${permitted.join(", ") || "none"}.`,
        { type: PROBLEMS.roleNotPermitted, required_roles: [...permitted] },
      );
    return me;
  }

  // ------------------------------------------------------------------------
  // Collections
  // ------------------------------------------------------------------------

  async function listView(
    url: URL,
    view: ListView,
    centre: string | null,
    pathParams: Record<string, string> = {},
  ): Promise<ServerResponse> {
    const request = parseListRequest(url.searchParams, view);
    if ("error" in request) throw badRequest(request.error);
    const wire = await loadWire(centre);
    const data = assemble(wire);
    const items = runListView(view, {
      data,
      wire,
      ops: data.operations,
      query: request.query,
      pathParams,
    });
    if (!items) throw notFound(url.pathname);
    const { limit, offset } = request;
    return {
      status: 200,
      body: buildPage(
        url,
        items.slice(offset, offset + limit),
        items.length,
        request,
        relative,
      ),
    };
  }

  async function listTable(
    url: URL,
    spec: TableSpec,
    centre: string | null,
  ): Promise<ServerResponse> {
    const request = parseListRequest(url.searchParams, undefined);
    if ("error" in request) throw badRequest(request.error);
    const { limit, offset } = request;
    const { data, error, status, count } = await scoped(
      spec,
      centre,
    )(client.from(spec.table).select("*", { count: "exact" }))
      .order("seq", { ascending: !spec.newestFirst })
      .range(offset, offset + limit - 1);
    let total = count;
    if (error) {
      if (error.code !== "PGRST103") fail(error, status);
      // The offset is past the end: report the total with an empty page.
      const head = await scoped(
        spec,
        centre,
      )(client.from(spec.table).select("id", { count: "exact", head: true }));
      if (head.error) fail(head.error, head.status);
      total = head.count;
    }
    const items = (data ?? []).map((row: Record<string, unknown>) =>
      fromRow(spec, row),
    );
    return {
      status: 200,
      body: buildPage(url, items, total ?? items.length, request, relative),
    };
  }

  async function getItem(
    spec: TableSpec,
    centre: string | null,
    id: string,
    path: string,
  ) {
    const { data, error, status } = await scoped(
      spec,
      centre,
    )(client.from(spec.table).select("*"))
      .eq("id", id)
      .maybeSingle();
    if (error) fail(error, status);
    if (!data) throw notFound(path);
    return { status: 200, body: fromRow(spec, data) };
  }

  async function createItem(
    collection: Collection,
    spec: TableSpec,
    centre: string | null,
    body: unknown,
    headers: Record<string, unknown>,
  ): Promise<ServerResponse> {
    const invalid = validateItem(collection, null, body);
    if (invalid) throw badRequest(invalid);
    const item = body as Record<string, unknown>;
    const row = toRow(spec, item, centre);
    const key = String(headerValue(headers, "Idempotency-Key") ?? "");
    if (spec.serverIds) {
      delete row.id;
      if (UUID.test(key)) row.idempotency_key = key;
    }
    const { data, error, status } = await client
      .from(spec.table)
      .insert(row)
      .select("*")
      .single();
    if (error) {
      if (
        error.code === "23505" &&
        row.idempotency_key &&
        /idempotency_key/.test(error.message + error.details)
      ) {
        const replay = await client
          .from(spec.table)
          .select("*")
          .eq("idempotency_key", key)
          .single();
        if (replay.error) fail(replay.error, replay.status);
        return { status: 201, body: fromRow(spec, replay.data) };
      }
      if (error.code === "23505")
        throw new Problem(
          409,
          "Conflict",
          `An item with id "${String(item.id)}" already exists. Use PUT or PATCH to replace it.`,
        );
      fail(error, status);
    }
    return { status: 201, body: fromRow(spec, data) };
  }

  async function replaceItem(
    collection: Collection,
    spec: TableSpec,
    centre: string | null,
    id: string,
    body: unknown,
    path: string,
  ): Promise<ServerResponse> {
    const invalid = validateItem(collection, id, body);
    if (invalid) throw badRequest(invalid);
    const {
      id: _id,
      centre_id: _centre,
      ...row
    } = toRow(spec, { ...(body as Record<string, unknown>), id }, centre);
    const { data, error, status } = await scoped(
      spec,
      centre,
    )(client.from(spec.table).update(row))
      .eq("id", id)
      .select("*");
    if (error) fail(error, status);
    if (!data?.length) throw notFound(path);
    return { status: 200, body: fromRow(spec, data[0]) };
  }

  async function deleteItem(
    spec: TableSpec,
    centre: string | null,
    id: string,
    path: string,
  ): Promise<ServerResponse> {
    const { data, error, status } = await scoped(
      spec,
      centre,
    )(client.from(spec.table).delete())
      .eq("id", id)
      .select("id");
    if (error) fail(error, status);
    if (!data?.length) throw notFound(path);
    if (spec.collection === "students" && centre !== null)
      await removeStudentMedia(centre, id);
    return { status: 204 };
  }

  // ------------------------------------------------------------------------
  // Student media and histories
  // ------------------------------------------------------------------------

  const mediaPath = (centre: string, student: string, document?: string) =>
    document === undefined
      ? `${centre}/${student}/photo`
      : `${centre}/${student}/documents/${document}`;

  async function getImage(name: string, path: string): Promise<ServerResponse> {
    const { data, error } = await client.storage
      .from(MEDIA_BUCKET)
      .download(name);
    if (error || !data) {
      const status = (error as { status?: number; statusCode?: string } | null)
        ?.status;
      if (
        !error ||
        status === 400 ||
        status === 404 ||
        /not found/i.test(error.message)
      )
        throw notFound(path);
      throw new NetworkError(error.message);
    }
    const bytes = new Uint8Array(await data.arrayBuffer());
    const type = IMAGE_TYPES.includes(data.type) ? data.type : "image/jpeg";
    return { status: 200, body: { data: toBase64(bytes), content_type: type } };
  }

  async function putImage(
    name: string,
    body: unknown,
  ): Promise<ServerResponse> {
    if (
      !isObject(body) ||
      typeof body.data !== "string" ||
      typeof body.content_type !== "string" ||
      !IMAGE_TYPES.includes(body.content_type)
    )
      throw badRequest(
        "The image must have base64 data and a JPEG, PNG or GIF content_type.",
      );
    const bytes = fromBase64(body.data);
    if (!bytes || !bytes.length)
      throw badRequest("The image data is not valid base64.");
    if (bytes.length > MAX_IMAGE_BYTES)
      throw badRequest("The image must be at most 5 MB.");
    const { error } = await client.storage
      .from(MEDIA_BUCKET)
      .upload(name, bytes, { contentType: body.content_type, upsert: true });
    if (error) {
      if (/row-level security|unauthori[sz]ed|403/i.test(error.message))
        throw new Problem(403, "Role not permitted", error.message, {
          type: PROBLEMS.roleNotPermitted,
        });
      throw new NetworkError(error.message);
    }
    return { status: 204 };
  }

  async function deleteImage(name: string): Promise<ServerResponse> {
    const { error } = await client.storage.from(MEDIA_BUCKET).remove([name]);
    if (error) throw new NetworkError(error.message);
    return { status: 204 };
  }

  async function removeStudentMedia(centre: string, student: string) {
    try {
      const bucket = client.storage.from(MEDIA_BUCKET);
      const documents = await bucket.list(`${centre}/${student}/documents`);
      await bucket.remove([
        mediaPath(centre, student),
        ...(documents.data ?? []).map((file) =>
          mediaPath(centre, student, file.name),
        ),
      ]);
    } catch {
      // Best effort: orphaned images are unreachable once the student is gone.
    }
  }

  async function studentAttendance(
    centre: string,
    student: string,
    path: string,
  ) {
    await requireStudent(centre, student, path);
    const { data, error, status } = await client
      .from("attendance_marks")
      .select("id, status")
      .eq("centre_id", centre)
      .like("id", `%:${student.replace(/[%_\\]/g, "\\$&")}`);
    if (error) fail(error, status);
    return { status: 200, body: attendanceHistory(data ?? [], student) };
  }

  async function requireStudent(centre: string, student: string, path: string) {
    const { data, error, status } = await client
      .from("students")
      .select("id")
      .eq("centre_id", centre)
      .eq("id", student)
      .maybeSingle();
    if (error) fail(error, status);
    if (!data) throw notFound(path);
  }

  // ------------------------------------------------------------------------
  // Platform administration (/admin/...)
  // ------------------------------------------------------------------------

  async function requireAdmin(method: string, path: string) {
    const me = await loadSelf();
    if (!me.admin)
      throw new Problem(
        403,
        "Role not permitted",
        `${method} ${path} requires a platform administrator.`,
        { type: PROBLEMS.roleNotPermitted, required_roles: ["admin"] },
      );
    return me;
  }

  async function selectAll(table: string, apply = (query: any) => query) {
    const rows: Record<string, unknown>[] = [];
    for (let from = 0; ; from += FETCH_CHUNK) {
      const { data, error, status } = await apply(
        client.from(table).select("*"),
      )
        .order("seq", { ascending: true })
        .range(from, from + FETCH_CHUNK - 1);
      if (error) fail(error, status);
      rows.push(...(data ?? []));
      if (!data || data.length < FETCH_CHUNK) break;
    }
    return rows;
  }

  /** Runs an Edge Function that sends something; `title` names its failure. */
  async function callFunction(
    name: string,
    title: string,
    body: Record<string, unknown>,
  ): Promise<ServerResponse> {
    const { data, error } = await client.functions.invoke(name, { body });
    if (!error) return { status: 201, body: data };
    const context = (error as { context?: Response }).context;
    let detail = error.message;
    let statusCode = 502;
    if (context && typeof context.json === "function") {
      statusCode = context.status || statusCode;
      try {
        const problem = await context.json();
        detail = problem?.detail || problem?.error || detail;
      } catch {}
    }
    throw new Problem(
      statusCode >= 400 && statusCode < 600 ? statusCode : 502,
      title,
      detail,
    );
  }

  const sendInvitation = (centre: string, invitation: string) =>
    callFunction("send-invitation", "Invitation not sent", {
      centre,
      invitation,
    });

  async function adminCentreList() {
    const [centres, users, invitations] = await Promise.all([
      selectAll("centres"),
      selectAll("users"),
      selectAll("user_invitations", (query) => query.eq("role_id", "gestor")),
    ]);
    const table = (name: string) => findTable(name)!;
    return adminCentres(
      centres.map((row) => fromRow(table("centres"), row)),
      users.map((row) => fromRow(table("users"), row)),
      invitations.map((row) => fromRow(table("user-invitations"), row)),
    );
  }

  async function setCentreManagers(
    centre: string,
    managers: { email: string; name: string }[],
  ) {
    const { error, status } = await client.rpc("admin_set_centre_managers", {
      p_centre: centre,
      p_managers: managers,
    });
    if (error) fail(error, status);
  }

  async function adminRoute(
    url: URL,
    segments: string[],
    method: string,
    body: unknown,
  ): Promise<ServerResponse> {
    const path = url.pathname;
    await requireAdmin(method, path);
    const [, name, id] = segments;
    try {
      // Accessing a centre as its Gestor principal, and ending the access.
      if (
        name === "centres" &&
        segments.length === 4 &&
        segments[3] === "access"
      ) {
        if (method !== "POST") throw notAllowed(method, path);
        const { data, error, status } = await client.rpc("admin_start_access", {
          p_centre: id,
        });
        if (error) fail(error, status);
        return { status: 200, body: data };
      }
      if (
        name === "centres" &&
        segments[3] === "invitations" &&
        segments[5] === "email" &&
        segments.length === 6
      ) {
        if (method !== "POST") throw notAllowed(method, path);
        return sendInvitation(id, segments[4]);
      }
      // Direct delivery of a centre's receipts: the sender address and
      // number, and the providers' credentials (never read back).
      if (
        name === "centres" &&
        segments[3] === "receipt-delivery" &&
        segments.length === 4
      ) {
        if (method === "PUT") {
          const valid = validateSenders(body);
          if (valid.ok !== true)
            throw badRequest((valid as { detail: string }).detail);
          const { error, status } = await client.rpc(
            "admin_set_receipt_senders",
            {
              p_centre: id,
              p_email_from: valid.value.email_from,
              p_whatsapp_from: valid.value.whatsapp_from,
            },
          );
          if (error) fail(error, status);
        } else if (method !== "GET") throw notAllowed(method, path);
        const [senders, credentials] = await Promise.all([
          client.rpc("admin_receipt_delivery", { p_centre: id }),
          client.rpc("messaging_credentials_status", { p_centre: id }),
        ]);
        if (senders.error) fail(senders.error, senders.status);
        if (credentials.error) fail(credentials.error, credentials.status);
        return {
          status: 200,
          body: {
            ...(senders.data ?? { email_from: "", whatsapp_from: "" }),
            credentials: { ...EMPTY_CREDENTIALS, ...(credentials.data ?? {}) },
          },
        };
      }
      if (
        name === "centres" &&
        segments[3] === "receipt-delivery" &&
        segments[4] === "credentials" &&
        segments.length === 6
      ) {
        const provider = segments[5];
        if (method !== "PUT" && method !== "DELETE")
          throw notAllowed(method, path);
        let values: Record<string, string> | null = null;
        if (method === "PUT") {
          const valid = validateCredentials(provider, body);
          if (valid.ok !== true)
            throw badRequest((valid as { detail: string }).detail);
          values = valid.value;
        } else if (provider !== "resend" && provider !== "twilio")
          throw notFound(path);
        const { data, error, status } = await client.rpc(
          "set_messaging_credentials",
          { p_centre: id, p_provider: provider, p_values: values },
        );
        if (error) fail(error, status);
        return { status: 200, body: data };
      }
      if (name === "access" && segments.length === 2) {
        if (method !== "DELETE") throw notAllowed(method, path);
        const { error, status } = await client.rpc("admin_end_access");
        if (error) fail(error, status);
        return { status: 204 };
      }
      if (name === "centres" && segments.length === 2) {
        if (method === "GET") {
          const items = await adminCentreList();
          return { status: 200, body: { items, total: items.length } };
        }
        if (method !== "POST") throw notAllowed(method, path);
        const split = splitCentreBody(body, true);
        if ("error" in split) throw badRequest(split.error);
        const collection = findCollection("centres")!;
        const created = await createItem(
          collection,
          findTable("centres")!,
          null,
          split.centre,
          {},
        );
        const centreId = String((created.body as WireItem).id);
        await setCentreManagers(centreId, split.managers!);
        const item = (await adminCentreList()).find(
          (entry) => entry.id === centreId,
        );
        return { status: 201, body: item };
      }
      if (name === "centres" && segments.length === 3) {
        if (method !== "PUT") throw notAllowed(method, path);
        const split = splitCentreBody(body, false);
        if ("error" in split) throw badRequest(split.error);
        await replaceItem(
          findCollection("centres")!,
          findTable("centres")!,
          null,
          id,
          split.centre,
          path,
        );
        if (split.managers) await setCentreManagers(id, split.managers);
        const item = (await adminCentreList()).find((entry) => entry.id === id);
        if (!item) throw notFound(path);
        return { status: 200, body: item };
      }
      if (name === "audit-events" && segments.length === 2) {
        if (method !== "GET") throw notAllowed(method, path);
        const spec = findTable("audit-events")!;
        const rows = await selectAll(spec.table);
        const wire: WireData = {
          "audit-events": rows.map((row) => fromRow(spec, row)).reverse(),
        };
        const request = parseListRequest(
          url.searchParams,
          LIST_VIEWS["audit-events"],
        );
        if ("error" in request) throw badRequest(request.error);
        const data = assemble(wire);
        const items =
          runListView(LIST_VIEWS["audit-events"], {
            data,
            wire,
            ops: data.operations,
            query: request.query,
            pathParams: {},
          }) ?? [];
        const { limit, offset } = request;
        return {
          status: 200,
          body: buildPage(
            url,
            items.slice(offset, offset + limit),
            items.length,
            request,
            relative,
          ),
        };
      }
      throw notFound(path);
    } finally {
      if (method !== "GET") {
        invalidate();
        self = null;
      }
    }
  }

  // ------------------------------------------------------------------------
  // Routing
  // ------------------------------------------------------------------------

  async function route(request: ServerRequest): Promise<ServerResponse> {
    const url = requestUrl(request);
    const path = url.pathname;
    const method = request.method.toUpperCase();
    const write = method !== "GET";
    const body = parseBody(request.body);
    const headers = request.headers ?? {};
    const segments = path.split("/").filter(Boolean).map(decodeURIComponent);

    await requireSession();

    if (segments.join("/") === "users/self") {
      if (write) throw notAllowed(method, path);
      self = null;
      const me = await loadSelf();
      return { status: 200, body: me };
    }

    if (segments.join("/") === "users/self/last-centre") {
      if (method !== "PUT") throw notAllowed(method, path);
      const wanted = isObject(body) ? body.centre_id : undefined;
      if (typeof wanted !== "string")
        throw badRequest("centre_id is required.");
      const { error, status } = await client.rpc("set_last_centre", {
        p_centre: wanted,
      });
      if (error) fail(error, status);
      return { status: 204 };
    }

    if (segments[0] === "admin") return adminRoute(url, segments, method, body);

    const isCentre = segments[0] === "centres" && segments.length >= 3;
    const centre = isCentre ? segments[1] : null;
    const rest = isCentre ? segments.slice(2) : segments;
    const [name, id, sub, subId, leaf] = rest;

    if (centre !== null) {
      if (name === "dashboard" && rest.length === 1) {
        if (write) throw notAllowed(method, path);
        await authorise("dashboard", centre, false, method, path);
        for (const key of url.searchParams.keys())
          if (key !== "teacher_name" && key !== "teacher_id")
            throw badRequest(`Query parameter "${key}" is not supported.`);
        const teacherName = url.searchParams.get("teacher_name") ?? "";
        const teacherId = url.searchParams.get("teacher_id") ?? "";
        if (teacherName.length > 120)
          throw badRequest(
            "teacher_name must have between 1 and 120 characters.",
          );
        if (teacherId.length > 60) throw badRequest("teacher_id is too long.");
        const data = assemble(await loadWire(centre));
        return {
          status: 200,
          body: buildDashboard(data, centre, {
            teacherName: teacherName || undefined,
            teacherId: teacherId || undefined,
          }),
        };
      }
      if (name === "reports" && rest.length === 2) {
        if (write) throw notAllowed(method, path);
        await authorise("reports", centre, false, method, path);
        for (const key of url.searchParams.keys())
          if (key !== "from" && key !== "to")
            throw badRequest(`Query parameter "${key}" is not supported.`);
        if (!(REPORT_IDS as readonly string[]).includes(id))
          throw notFound(path);
        const period = reportPeriod(
          url.searchParams.get("from") ?? undefined,
          url.searchParams.get("to") ?? undefined,
        );
        if (typeof period === "string") throw badRequest(period);
        const data = assemble(await loadWire(centre));
        return {
          status: 200,
          body: buildReport(data, centre, id as ReportId, period),
        };
      }
      if (name === "document-scans" && rest.length === 1) {
        if (method !== "POST") throw notAllowed(method, path);
        await authorise("document-scans", centre, true, method, path);
        if (url.search) throw badRequest("Query parameters are not supported.");
        const valid = validateScanRequest(body);
        if (valid.ok !== true) {
          const failure = valid as { status: number; detail: string };
          if (failure.status === 422)
            throw new Problem(422, "Unreadable document", failure.detail, {
              type: PROBLEMS.unreadableDocument,
            });
          throw badRequest(failure.detail);
        }
        let reading: Awaited<ReturnType<DocumentReader>>;
        try {
          reading = await readDocument(valid.documentType, valid.pages);
        } catch (cause) {
          throw new Problem(
            422,
            "Unreadable document",
            `The document could not be read: ${cause instanceof Error ? cause.message : String(cause)}`,
            { type: PROBLEMS.unreadableDocument },
          );
        }
        const extracted = countFields(reading.fields);
        if (!extracted)
          throw new Problem(
            422,
            "Unreadable document",
            "No fields could be read from the document. Use a sharper, well-lit photo.",
            { type: PROBLEMS.unreadableDocument },
          );
        return {
          status: 200,
          body: {
            document_type: valid.documentType,
            pages: valid.pages.map((page) => ({
              side: page.side,
              content_type: page.type,
              size_bytes: page.bytes.length,
            })),
            fields: reading.fields,
            extracted_fields: extracted,
            confidence: Math.round(reading.confidence * 100) / 100,
          },
        };
      }
      if (name === "messaging-credentials" && rest.length <= 2) {
        if (url.search) throw badRequest("Query parameters are not supported.");
        if (rest.length === 1) {
          if (write) throw notAllowed(method, path);
          await authorise(name, centre, false, method, path);
          const { data, error, status } = await client.rpc(
            "messaging_credentials_status",
            { p_centre: centre },
          );
          if (error) fail(error, status);
          return {
            status: 200,
            body: { ...EMPTY_CREDENTIALS, ...(data ?? {}) },
          };
        }
        if (method !== "PUT" && method !== "DELETE")
          throw notAllowed(method, path);
        await authorise(name, centre, true, method, path);
        let values: Record<string, string> | null = null;
        if (method === "PUT") {
          const valid = validateCredentials(id, body);
          if (valid.ok !== true)
            throw badRequest((valid as { detail: string }).detail);
          values = valid.value;
        } else if (id !== "resend" && id !== "twilio") throw notFound(path);
        const { data, error, status } = await client.rpc(
          "set_messaging_credentials",
          { p_centre: centre, p_provider: id, p_values: values },
        );
        if (error) fail(error, status);
        return { status: 200, body: data };
      }
      if (name === "receipt-deliveries" && rest.length === 1) {
        if (method !== "POST") throw notAllowed(method, path);
        await authorise(name, centre, true, method, path);
        if (url.search) throw badRequest("Query parameters are not supported.");
        const valid = validateDeliveryRequest(body);
        if (valid.ok !== true)
          throw badRequest((valid as { detail: string }).detail);
        // The Edge Function holds the provider credentials and sends.
        return callFunction("send-receipt", "Receipt not sent", {
          ...valid.value,
          centre,
        });
      }
      // Emailing an invitation; the Edge Function checks who may.
      if (name === "user-invitations" && sub === "email" && rest.length === 3) {
        if (method !== "POST") throw notAllowed(method, path);
        await authorise(name, centre, true, method, path);
        return sendInvitation(centre, id);
      }
      if (name === "tuition-charges" && rest.length <= 2) {
        if (write) throw notAllowed(method, path);
        await authorise("tuition-charges", centre, false, method, path);
        const view = LIST_VIEWS["tuition-charges"];
        if (rest.length === 1) return listView(url, view, centre);
        const wire = await loadWire(centre);
        const data = assemble(wire);
        const item = runListView(view, {
          data,
          wire,
          ops: data.operations,
          query: { sort: null, q: "", filters: {} },
          pathParams: {},
        })?.find((entry) => entry.id === id);
        if (!item) throw notFound(path);
        return { status: 200, body: item };
      }
      if (name === "classes" && sub === "students" && rest.length === 3) {
        if (write) throw notAllowed(method, path);
        await authorise("class-students", centre, false, method, path);
        return listView(url, LIST_VIEWS["class-students"], centre, {
          class_id: id,
        });
      }
      if (name === "students" && id && sub) {
        const image =
          (sub === "photo" && rest.length === 3) ||
          (sub === "documents" && leaf === "image" && rest.length === 5);
        if (image) {
          await authorise("students", centre, write, method, path);
          const object = mediaPath(
            centre,
            id,
            sub === "photo" ? undefined : subId,
          );
          if (method === "GET") return getImage(object, path);
          if (method === "PUT") return putImage(object, body);
          if (method === "DELETE") return deleteImage(object);
          throw notAllowed(method, path);
        }
        if (
          rest.length === 3 &&
          (sub === "attendance-history" || sub === "academic-history")
        ) {
          if (write) throw notAllowed(method, path);
          await authorise("students", centre, false, method, path);
          if (url.search)
            throw badRequest("Query parameters are not supported.");
          if (sub === "attendance-history")
            return studentAttendance(centre, id, path);
          const wire = await loadWire(centre);
          const student = (wire.students ?? []).find((item) => item.id === id);
          if (!student) throw notFound(path);
          return { status: 200, body: academicHistory(wire, student) };
        }
        throw notFound(path);
      }
    }

    const collection = name ? findCollection(name) : undefined;
    const spec = name ? findTable(name) : undefined;
    if (
      !collection ||
      !spec ||
      rest.length > 2 ||
      (collection.scope === "centre") !== (centre !== null)
    )
      throw notFound(path);

    const roleCentre =
      centre ?? (collection.name === "centres" && id !== undefined ? id : null);
    if (write && READ_ONLY.has(collection.name)) throw notAllowed(method, path);
    await authorise(collection.name, roleCentre, write, method, path);

    const done = async (result: Promise<ServerResponse>) => {
      try {
        return await result;
      } finally {
        invalidate();
        // A new one, or one resumed, may have months to register.
        if (collection.name === "recurring-expenses") recurring.clear();
        if (collection.name === "users" || collection.name === "centres")
          self = null;
      }
    };

    if (id === undefined) {
      if (method === "GET") {
        const view = LIST_VIEWS[collection.name];
        return view
          ? listView(url, view, centre)
          : listTable(url, spec, centre);
      }
      if (method === "POST")
        return done(createItem(collection, spec, centre, body, headers));
      throw notAllowed(method, path);
    }
    if (method === "GET") return getItem(spec, centre, id, path);
    if (method === "PUT")
      return done(replaceItem(collection, spec, centre, id, body, path));
    if (method === "DELETE") return done(deleteItem(spec, centre, id, path));
    throw notAllowed(method, path);
  }

  async function handle(request: ServerRequest): Promise<ServerResponse> {
    try {
      return await route(request);
    } catch (error) {
      if (error instanceof Problem) return error.response();
      throw error;
    }
  }

  return { handle, reset };
}

export type SupabaseServer = ReturnType<typeof createSupabaseServer>;

const ORIGIN = "http://api.invalid";

function requestUrl(request: ServerRequest): URL {
  const raw = request.url.replace(/^https?:\/\/[^/]+/, "");
  const marker = raw.indexOf("/api/");
  const url = new URL(marker >= 0 ? raw.slice(marker + 4) : raw, ORIGIN);
  for (const [key, value] of Object.entries(request.params ?? {})) {
    if (value === undefined || value === null) continue;
    url.searchParams.set(
      key,
      Array.isArray(value) ? value.join(",") : String(value),
    );
  }
  return url;
}

const relative = (url: URL) => url.pathname + url.search;

function parseBody(body: unknown): unknown {
  if (typeof body !== "string") return body;
  try {
    return JSON.parse(body);
  } catch {
    throw badRequest("The request body must be valid JSON.");
  }
}

function headerValue(headers: Record<string, unknown>, name: string) {
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers))
    if (key.toLowerCase() === wanted) return value;
  return undefined;
}
