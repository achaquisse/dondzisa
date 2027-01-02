import { createSeedData, DEMO_PLATFORM_ADMINS } from "./seed.ts";
import { adminCentres, splitCentreBody } from "./administration.ts";
import type { ManagerRequest } from "./administration.ts";
import {
  assemble,
  CENTRE_COLLECTIONS,
  disassemble,
  findCollection,
  hasServerIds,
  ORGANISATION_COLLECTIONS,
  ROLE_SCOPES,
  validateItem,
} from "./resources.ts";
import type {
  Collection,
  ManagementData,
  WireData,
  WireItem,
} from "./resources.ts";
import { academicHistory } from "./academicHistory.ts";
import {
  attendanceHistory,
  LIST_VIEWS,
  enrollmentsOf,
  hashCode,
  inventDemoReceipts,
  runListView,
  studentCharges,
} from "./listViews.ts";
import { isEnrolmentFeeKey } from "./enrolmentYears.ts";
import { planComponents, planOf } from "./assessment.ts";
import { isoLabel } from "./tuition.ts";
import { dayOfMonth, monthsOf } from "./periods.ts";
import { currentMonth, DEMO_TODAY, fixToday, shiftMonth } from "./today.ts";
import type { ListQuery, ListView } from "./listViews.ts";
import { buildPage, parseListRequest } from "./listQuery.ts";
import { resolveAssociation } from "../auth/association.ts";
import type { AuthCentre, AuthUser } from "../auth/association.ts";
import {
  buildDashboard,
  buildReport,
  REPORT_IDS,
  reportPeriod,
} from "./insights.ts";
import type { ReportId } from "./insights.ts";
import { sha256Hex } from "./sha256.ts";
import { invitationSetupError } from "./invitationEmail.ts";
import { scanDocument } from "./documentScan.ts";
import {
  channelSettingsError,
  credentialHint,
  EMPTY_CREDENTIALS,
  PROVIDER_OF,
  validateCredentials,
  validateSenders,
  validateDeliveryRequest,
} from "./receiptDelivery.ts";
import type {
  CredentialsStatus,
  MessagingProvider,
} from "./receiptDelivery.ts";
import {
  readMockCredential,
  readUnverifiedIdToken,
} from "../auth/googleIdentity.ts";

export const MOCK_STORAGE_KEY = "omniscience-mock-api-v4";

export {
  DEFAULT_PAGE_LIMIT,
  MAX_FILTER_LENGTH,
  MAX_FILTER_VALUES,
  MAX_PAGE_LIMIT,
  MAX_SORT_LENGTH,
} from "./listQuery.ts";
export { MAX_SEARCH_LENGTH } from "./inputRules.ts";

export type MockStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type MockRequest = {
  method: string;
  url: string;
  headers: Record<string, string | null | undefined>;
  body?: string | null;
};

export type MockResponse = {
  status: number;
  headers: Record<string, string>;
  body?: unknown;
};

export type TenantStore = {
  organisation: WireData;
  centres: Record<string, WireData>;
  /** The centre each user (by id) was last in. */
  lastCentres?: Record<string, string>;
  /** By centre: the user (id) who accepted each invitation (id). */
  acceptedInvitations?: Record<string, Record<string, string>>;
  /** By centre: the last month each recurring expense (id) was handled in. */
  recurringMonths?: Record<string, Record<string, string>>;
};

type Problem = {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  [extension: string]: unknown;
};

// The demonstration data describes one day, whatever the real date is.
fixToday(DEMO_TODAY);
inventDemoReceipts();

const PROBLEM_BASE = "/problems/";

export const PROBLEM_TYPES = {
  invalidCredential: PROBLEM_BASE + "invalid-credential",
  userNotAssociated: PROBLEM_BASE + "user-not-associated",
  centreAccessDenied: PROBLEM_BASE + "centre-access-denied",
  roleNotPermitted: PROBLEM_BASE + "role-not-permitted",
  unreadableDocument: PROBLEM_BASE + "unreadable-document",
} as const;

const AUDIT_MODULES: Record<string, string> = {
  centres: "Centros e acessos",
  users: "Centros e acessos",
  "user-invitations": "Centros e acessos",
  courses: "Cursos e turmas",
  classes: "Cursos e turmas",
  "class-cancellations": "Cursos e turmas",
  students: "Estudantes",
  "student-enrollments": "Estudantes",
  "student-documents": "Estudantes",
  "attendance-marks": "Presenças",
  "grade-entries": "Avaliações",
  "exam-grades": "Avaliações",
  "continuous-assessments": "Avaliações",
  "paid-charges": "Mensalidades",
  "charge-receipts": "Mensalidades",
  "waived-charges": "Mensalidades",
  "charge-discounts": "Mensalidades",
  "payment-reversals": "Mensalidades",
  "receipt-counters": "Mensalidades",
  "centre-settings": "Centros e acessos",
  expenses: "Despesas",
  "recurring-expenses": "Despesas",
};

const AUDIT_ACTIONS: Record<string, Partial<Record<string, string>>> = {
  centres: { POST: "perm", PUT: "perm", PATCH: "perm", DELETE: "perm" },
  users: { POST: "perm", PUT: "perm", PATCH: "perm", DELETE: "perm" },
  "user-invitations": { POST: "perm", PUT: "perm", PATCH: "perm" },
  "paid-charges": { POST: "pay", PUT: "pay" },
  "waived-charges": { POST: "cancel", PUT: "cancel" },
  "payment-reversals": { POST: "cancel", PUT: "cancel" },
};

const DEFAULT_ACTIONS: Record<string, string> = {
  POST: "create",
  PUT: "update",
  PATCH: "update",
  DELETE: "delete",
};

const TOKEN_LIFETIME_MS = 3_600_000;

const pad = (value: number) => String(value).padStart(2, "0");

const localMinute = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;

const isoSeconds = (time: number) =>
  new Date(time).toISOString().replace(/\.\d{3}Z$/, "Z");

function tokenTimes(token: string, now: number) {
  const parts = token.split(".");
  let claims: Record<string, unknown> = {};
  try {
    const payload = parts.length === 3 ? parts[1] : parts[parts.length - 1];
    claims = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
    ) as Record<string, unknown>;
  } catch {}
  const seconds = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) ? value * 1000 : null;
  const issued = seconds(claims.iat) ?? now;
  const expires = seconds(claims.exp) ?? issued + TOKEN_LIFETIME_MS;
  return { issued: isoSeconds(issued), expires: isoSeconds(expires) };
}

const deviceLabel = (request: MockRequest) => {
  const agent = header(request, "User-Agent") ?? "";
  const browser = /Edg\//.test(agent)
    ? "Edge"
    : /Chrome\//.test(agent)
      ? "Chrome"
      : /Firefox\//.test(agent)
        ? "Firefox"
        : /Safari\//.test(agent)
          ? "Safari"
          : "";
  const system = /Android/.test(agent)
    ? "Android"
    : /iPhone|iPad/.test(agent)
      ? "iPhone"
      : /Windows/.test(agent)
        ? "Windows"
        : /Mac OS X/.test(agent)
          ? "macOS"
          : /Linux/.test(agent)
            ? "Linux"
            : "";
  return [browser, system].filter(Boolean).join(" · ") || "Cliente da API";
};

/**
 * Tuition the demo students have already paid: every month due before the
 * reference date, except the two most recent ones of students marked as late
 * payers.
 */
/**
 * Demo history of the archived classes: as many students as each class
 * recorded (preferring students who carried on in the same course), with
 * their enrolments and final grades, so a finished class lists its record.
 */
function demoHistory(records: any) {
  const enr: Record<string, any[]> = {};
  const grades: Record<string, { scores: Record<string, number> }> = {};
  const courseOf = new Map(
    records.turmas.map((cls: any) => [cls.id, cls.course]),
  );
  // Periods each student already has in a course (no overlaps there).
  const busy = new Map<string, [string, string][]>(); // key: student|course
  const free = (student: any, cls: any) =>
    !(busy.get(student.id + "|" + cls.course) ?? []).some(
      ([sd, ed]) => sd <= cls.ed && cls.sd <= ed,
    );
  for (const cls of records.pastTurmas) {
    const plan = planOf(records.courses.find((c: any) => c.id === cls.course));
    const continued = (student: any) =>
      student.turmas.some((id: string) => courseOf.get(id) === cls.course)
        ? 0
        : 1;
    const picked = records.students
      // Drop-outs left the centre: their record stays as it is.
      .filter((student: any) => student.status !== "drop" && free(student, cls))
      .sort(
        (a: any, b: any) =>
          continued(a) - continued(b) ||
          hashCode(a.id + cls.id) - hashCode(b.id + cls.id),
      )
      .slice(0, cls.n || 0);
    // The occupancy of the archived class: who completed it.
    const dropsOne = picked.length > 6;
    cls.n = picked.length - (dropsOne ? 1 : 0);
    for (const [index, student] of picked.entries()) {
      busy.set(student.id + "|" + cls.course, [
        ...(busy.get(student.id + "|" + cls.course) ?? []),
        [cls.sd, cls.ed],
      ]);
      enr[student.id] = [
        ...(enr[student.id] ?? enrollmentsOf(student, {})),
        // The last student of a larger class dropped out half way.
        dropsOne && index === picked.length - 1
          ? {
              id: cls.id,
              st: "dropped",
              date: isoLabel(cls.sd),
              reason: "Falta de disponibilidade",
            }
          : { id: cls.id, st: "active", since: cls.sd },
      ];
      const h = hashCode(student.id + cls.id);
      const level = 8 + (h % 10);
      const scores: Record<string, number> = {};
      for (const component of planComponents(plan)) {
        if (component.kind === "resit") continue;
        const k = hashCode(component.key + student.id + cls.id);
        scores[component.key] = Math.max(
          0,
          Math.min(
            20,
            level + (k % 7) - 2 + (component.kind === "exam" ? 1 : 0),
          ),
        );
      }
      if (plan.resit && scores.exam !== undefined && scores.exam < 10)
        scores.resit = Math.min(20, scores.exam + 3 + (h % 4));
      // A drop-out has only the grades of the start of the class.
      if (dropsOne && index === picked.length - 1)
        for (const key of Object.keys(scores).slice(1)) delete scores[key];
      grades[cls.id + student.id] = { scores };
    }
  }
  return { enr, grades };
}

function demoPayments(
  records: any,
  ops: Record<string, any> = {},
): Record<string, true> {
  const paid: Record<string, true> = {};
  for (const student of records.students) {
    const archived = new Set(records.pastTurmas.map((cls: any) => cls.id));
    const due = studentCharges(student, records, ops)
      .filter(
        (charge) =>
          !isEnrolmentFeeKey(charge.k) &&
          charge.st === "late" &&
          (charge.dueIso ?? "") < DEMO_TODAY,
      )
      .sort((a, b) => (a.dueIso ?? "").localeCompare(b.dueIso ?? ""));
    // The tuition of finished (archived) classes is paid; late students owe
    // their last two months in the current classes.
    const current = due.filter((charge) => !archived.has(charge.classId));
    const owed = student.status === "late" ? current.slice(-2) : [];
    for (const charge of due) if (!owed.includes(charge)) paid[charge.k] = true;
  }
  return paid;
}

export const createInitialData = (): ManagementData => {
  const { records, admin, finance } = createSeedData();
  const { expenses: _expenses, users: _users, ...current } = records;
  const { enr, grades } = demoHistory(current);
  return {
    records: current,
    admin,
    finance,
    operations: {
      rc: 1043,
      enr,
      grades,
      paid: demoPayments(current, { enr }),
    },
  };
};

export const DERIVED_COLLECTIONS = ["tuition-charges"];

const emptyCentre = (): WireData =>
  Object.fromEntries(CENTRE_COLLECTIONS.map((item) => [item.name, []]));

export function partitionByCentre(wire: WireData): TenantStore {
  const organisation: WireData = Object.fromEntries(
    ORGANISATION_COLLECTIONS.map((item) => [item.name, wire[item.name] ?? []]),
  );
  const centres: Record<string, WireData> = Object.fromEntries(
    organisation.centres.map((centre) => [centre.id, emptyCentre()]),
  );
  const home = organisation.centres[0]?.id;
  if (home === undefined) return { organisation, centres };
  for (const collection of CENTRE_COLLECTIONS)
    for (const item of wire[collection.name] ?? []) {
      const owner = collection.centreField
        ? item[collection.centreField]
        : undefined;
      const centre = typeof owner === "string" && centres[owner] ? owner : home;
      centres[centre][collection.name].push(item);
    }
  return { organisation, centres };
}

export const createInitialStore = () =>
  partitionByCentre(disassemble(createInitialData()));

const header = (request: MockRequest, name: string) => {
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(request.headers))
    if (key.toLowerCase() === wanted && typeof value === "string") return value;
  return null;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasCollections = (value: unknown, collections: readonly Collection[]) =>
  isObject(value) &&
  collections.every((collection) => Array.isArray(value[collection.name]));

const isTenantStore = (value: unknown): value is TenantStore =>
  isObject(value) &&
  hasCollections(value.organisation, ORGANISATION_COLLECTIONS) &&
  isObject(value.centres) &&
  Object.values(value.centres).every((centre) =>
    hasCollections(centre, CENTRE_COLLECTIONS),
  );

export function mergePatch(target: unknown, patch: unknown): unknown {
  if (!isObject(patch)) return patch;
  const result: Record<string, unknown> = isObject(target) ? { ...target } : {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete result[key];
    else result[key] = mergePatch(result[key], value);
  }
  return result;
}

export function createMockServer({ storage }: { storage?: MockStorage } = {}) {
  const load = (): TenantStore => {
    try {
      const stored = JSON.parse(storage?.getItem(MOCK_STORAGE_KEY) ?? "null");
      if (isTenantStore(stored)) return stored;
    } catch {}
    return createInitialStore();
  };

  let store = load();
  const idempotent = new Map<string, MockResponse>();
  // Messaging provider credentials per centre (never returned, only hints).
  // Kept in memory: like the real API, secrets do not live with the data.
  const credentials = new Map<string, CredentialsStatus>();
  /** Receipts "sent" by the mock API, for tests. */
  const deliveries: Array<Record<string, unknown>> = [];

  const save = () => {
    try {
      storage?.setItem(MOCK_STORAGE_KEY, JSON.stringify(store));
    } catch {}
  };

  const respond = (
    flowId: string,
    status: number,
    body?: unknown,
    headers: Record<string, string> = {},
  ): MockResponse => ({
    status,
    headers: {
      "X-Flow-ID": flowId,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body,
  });

  const problem = (
    flowId: string,
    { type, ...rest }: Problem,
    headers: Record<string, string> = {},
  ): MockResponse => ({
    status: rest.status,
    headers: {
      "X-Flow-ID": flowId,
      "Content-Type": "application/problem+json",
      ...headers,
    },
    body: type ? { type, ...rest } : rest,
  });

  // Platform administrators' access to a centre (as its Gestor principal),
  // by email: one centre at a time, for ADMIN_ACCESS_MS at most.
  const adminAccess = new Map<
    string,
    { centre: string; started: number; expires: number }
  >();
  const ADMIN_ACCESS_MS = 4 * 60 * 60 * 1000;
  const activeAccess = (email: string) => {
    const access = adminAccess.get(email.toLowerCase());
    const centre =
      access &&
      store.organisation.centres.find(
        (item) => item.id === access.centre && item.status !== "archived",
      );
    return access && centre && access.expires > Date.now()
      ? { ...access, item: centre }
      : null;
  };
  const isoSeconds = (ms: number) =>
    new Date(ms).toISOString().replace(/\.\d{3}Z$/, "Z");
  const auditAccess = (
    request: MockRequest,
    user: AuthUser,
    centre: string,
    description: string,
  ) => {
    if (!store.centres[centre]) return;
    write(centre, "audit-events", [
      {
        id: generateId(findCollection("audit-events")!),
        occurred_at: localMinute(new Date()),
        user_name: user.name,
        action: "perm",
        module_label: "Centros e acessos",
        description,
        centre_id: centre,
        value_before: "",
        value_after: "",
        ip_address: "127.0.0.1",
        device_label: deviceLabel(request),
      },
      ...store.centres[centre]["audit-events"],
    ]);
  };

  const authenticate = (request: MockRequest, flowId: string) => {
    const match = /^Bearer\s+(\S+)$/i.exec(
      header(request, "Authorization") ?? "",
    );
    const profile = match
      ? (readMockCredential(match[1]) ?? readUnverifiedIdToken(match[1]))
      : null;
    if (!profile)
      return {
        error: problem(
          flowId,
          {
            type: PROBLEM_TYPES.invalidCredential,
            title: "Invalid credential",
            status: 401,
            detail: "A valid Google ID token is required as bearer token.",
          },
          { "WWW-Authenticate": 'Bearer realm="omniscience-management"' },
        ),
      };
    const email = profile.email.trim().toLowerCase();
    const users = store.organisation.users;
    let user = users.find((item) => String(item.email).toLowerCase() === email);
    const invitations = Object.entries(store.centres).flatMap(
      ([centre, data]) =>
        (data["user-invitations"] ?? [])
          .filter(
            (item) =>
              String(item.email).toLowerCase() === email &&
              store.organisation.centres.some(
                (c) => c.id === centre && c.status !== "archived",
              ) &&
              ["gestor", "secretaria", "professor"].includes(
                String(item.role_id),
              ),
          )
          .map((item) => ({ centre, item })),
    );
    if ((!user || user.status === "active") && invitations.length) {
      if (!user) {
        user = {
          id: generateId(findCollection("users")!),
          email,
          name: profile.name || String(invitations[0].item.name) || email,
          status: "active",
          centre_roles: {},
          sign_in_method: "google",
        };
      }
      const roles = {
        ...((user.centre_roles as Record<string, string>) ?? {}),
      };
      for (const { centre, item } of invitations)
        if (!roles[centre]) roles[centre] = String(item.role_id);
      user.centre_roles = roles;
      write(null, "users", [
        ...users.filter((item) => item.id !== user!.id),
        user,
      ]);
      for (const { centre, item: invitation } of invitations) {
        write(
          centre,
          "user-invitations",
          store.centres[centre]["user-invitations"].filter(
            (item) => item.id !== invitation.id,
          ),
        );
        settleInvitation(centre, invitation);
      }
    }
    if (
      user &&
      user.status === "active" &&
      profile.picture?.startsWith("https://") &&
      profile.picture.length <= 2048 &&
      user.picture !== profile.picture
    ) {
      user.picture = profile.picture;
      write(
        null,
        "users",
        store.organisation.users.map((item) =>
          item.id === user!.id ? user! : item,
        ),
      );
    }
    const admin = DEMO_PLATFORM_ADMINS.includes(email);
    let result = resolveAssociation(
      profile.email,
      assemble({
        centres: store.organisation.centres,
        users: store.organisation.users,
      }),
    );
    // Platform administrators may sign in without a centre.
    if (result.status === "not_associated" && admin)
      result = {
        status: "ok",
        user:
          user && user.status === "active"
            ? {
                id: String(user.id),
                name: String(user.name ?? email),
                email: String(user.email),
              }
            : { id: "", name: profile.name || email, email },
        centres: [],
      };
    if (result.status === "not_associated")
      return {
        error: problem(flowId, {
          type: PROBLEM_TYPES.userNotAssociated,
          title: "User not associated",
          status: 403,
          detail:
            "The account is not associated with any active learning centre.",
          email: result.email,
        }),
      };
    recordSignIn(match![1], result.user);
    // During an administrator's access, the centre is theirs as Gestor.
    const access = admin ? activeAccess(email) : null;
    if (access)
      return {
        result: {
          ...result,
          centres: [
            ...result.centres.filter((item) => item.slug !== access.centre),
            {
              slug: access.centre,
              name: String(access.item.name ?? ""),
              city: String(access.item.city ?? ""),
              role: "gestor",
              access: true,
            },
          ],
          admin,
          access: {
            centre_id: access.centre,
            centre_name: String(access.item.name ?? ""),
            expires_at: isoSeconds(access.expires),
          },
        },
      };
    return { result: { ...result, admin } };
  };

  const recordSignIn = (token: string, user: AuthUser) => {
    const fingerprint = sha256Hex(token);
    const signIns = store.organisation["sign-ins"];
    if (signIns.some((item) => item.token_fingerprint === fingerprint)) return;
    const now = Date.now();
    const times = tokenTimes(token, now);
    write(null, "sign-ins", [
      {
        id: generateId(findCollection("sign-ins")!),
        user_id: user.id || null,
        user_name: user.name,
        email: user.email,
        signed_in_at: isoSeconds(now),
        token_fingerprint: fingerprint,
        token_issued_at: times.issued,
        token_expires_at: times.expires,
      },
      ...signIns,
    ]);
    write(
      null,
      "users",
      store.organisation.users.map((item) =>
        item.id === user.id
          ? { ...item, last_login_at: isoSeconds(now) }
          : item,
      ),
    );
  };

  /**
   * The classes of an invitation that is gone: they go to the account that
   * accepted it, or are left without a teacher when it was withdrawn.
   */
  const settleInvitation = (centre: string, invitation: WireItem) => {
    const email = String(invitation.email).toLowerCase();
    const member = store.organisation.users.find(
      (user) =>
        String(user.email).toLowerCase() === email &&
        ["gestor", "professor"].includes(rolesOf(user)[centre]),
    );
    if (member)
      store.acceptedInvitations = {
        ...store.acceptedInvitations,
        [centre]: {
          ...store.acceptedInvitations?.[centre],
          [invitation.id]: member.id,
        },
      };
    write(
      centre,
      "classes",
      store.centres[centre].classes.map((item) =>
        item.teacher_id !== invitation.id
          ? item
          : member
            ? withTeacher(centre, item)
            : { ...item, teacher_id: "", teacher_name: "Sem professor" },
      ),
    );
  };

  /**
   * A browser that loaded the centre before an invitation was accepted still
   * knows the teacher by the invitation's id.
   */
  const withTeacher = (centre: string, item: WireItem): WireItem => {
    const accepted =
      store.acceptedInvitations?.[centre]?.[String(item.teacher_id)];
    const member = store.organisation.users.find(
      (user) => user.id === accepted,
    );
    return member
      ? {
          ...item,
          teacher_id: member.id,
          teacher_name: String(member.name || member.email),
        }
      : item;
  };

  const recordAudit = (
    request: MockRequest,
    user: AuthUser,
    centres: string[],
    collection: Collection,
    method: string,
    id: string,
    before: WireItem | undefined,
    after: unknown,
  ) => {
    const auditCollection = findCollection("audit-events")!;
    const summary = (value: unknown) =>
      isObject(value) ? JSON.stringify(value).slice(0, 500) : "";
    for (const centre of centres) {
      if (!store.centres[centre]) continue;
      const events = store.centres[centre]["audit-events"];
      write(centre, "audit-events", [
        {
          id: generateId(auditCollection),
          occurred_at: localMinute(new Date()),
          user_name: user.name,
          action:
            AUDIT_ACTIONS[collection.name]?.[method] ?? DEFAULT_ACTIONS[method],
          module_label: AUDIT_MODULES[collection.name] ?? collection.name,
          description: `${method} ${collection.name}/${id}`,
          centre_id: centre,
          value_before: summary(before),
          value_after: method === "DELETE" ? "" : summary(after),
          ip_address: "127.0.0.1",
          device_label: deviceLabel(request),
        },
        ...events,
      ]);
    }
  };

  const auditCentres = (
    collection: Collection,
    centre: string | null,
    id: string,
    before: WireItem | undefined,
    after: unknown,
    allowed: AuthCentre[],
  ) => {
    if (centre !== null) return [centre];
    const mine = new Set(allowed.map((item) => item.slug));
    const touched = new Set<string>();
    if (collection.name === "centres") touched.add(id);
    if (collection.name === "users")
      for (const value of [before, after])
        if (isObject(value) && isObject(value.centre_roles))
          for (const slug of Object.keys(value.centre_roles)) touched.add(slug);
    return [...touched].filter((slug) => mine.has(slug));
  };

  const badRequest = (flowId: string, detail: string) =>
    problem(flowId, { title: "Bad Request", status: 400, detail });

  const notFound = (flowId: string, url: URL) =>
    problem(flowId, {
      title: "Not Found",
      status: 404,
      detail: `No resource found at ${url.pathname}.`,
    });

  const scopedWire = (centre: string): WireData => ({
    ...store.organisation,
    ...store.centres[centre],
  });

  const viewContext = (
    centre: string,
    query: ListQuery,
    pathParams: Record<string, string> = {},
  ) => {
    const wire = scopedWire(centre);
    const domain = assemble(wire);
    return { data: domain, wire, ops: domain.operations, query, pathParams };
  };

  const listItems = (
    url: URL,
    viewName: string,
    flowId: string,
    centre: string | null,
    pathParams: Record<string, string> = {},
  ) => {
    const view: ListView | undefined = LIST_VIEWS[viewName];
    const request = parseListRequest(url.searchParams, view);
    if ("error" in request) return badRequest(flowId, request.error);
    let items: WireItem[] | null;
    if (view && centre !== null)
      items = runListView(view, viewContext(centre, request.query, pathParams));
    else if (view) {
      const wire = store.organisation;
      const domain = assemble(wire);
      items = runListView(view, {
        data: domain,
        wire,
        ops: domain.operations,
        query: request.query,
        pathParams,
      });
    } else
      items =
        (centre === null ? store.organisation : store.centres[centre])[
          viewName
        ] ?? null;
    if (!items) return notFound(flowId, url);
    const { limit, offset } = request;
    return respond(
      flowId,
      200,
      buildPage(
        url,
        items.slice(offset, offset + limit),
        items.length,
        request,
      ),
    );
  };

  const bucket = (centre: string | null) =>
    centre === null ? store.organisation : store.centres[centre];

  const write = (centre: string | null, name: string, items: WireItem[]) => {
    if (centre === null)
      store = {
        ...store,
        organisation: { ...store.organisation, [name]: items },
      };
    else
      store = {
        ...store,
        centres: {
          ...store.centres,
          [centre]: { ...store.centres[centre], [name]: items },
        },
      };
    if (centre === null && name === "centres")
      for (const item of items)
        if (!store.centres[item.id])
          store = {
            ...store,
            centres: { ...store.centres, [item.id]: emptyCentre() },
          };
    save();
  };

  const allItems = (name: string) => [
    ...(store.organisation[name] ?? []),
    ...Object.values(store.centres).flatMap((centre) => centre[name] ?? []),
  ];

  const generateId = (collection: Collection) => {
    const taken = new Set(allItems(collection.name).map((item) => item.id));
    const prefix = collection.idPrefix!;
    const pattern = new RegExp(`^${prefix}(\\d+)$`);
    let next =
      Math.max(
        0,
        ...[...taken].map((id) => Number(pattern.exec(id)?.[1] ?? 0)),
      ) + 1;
    while (taken.has(prefix + next)) next++;
    return prefix + next;
  };

  /**
   * Registers the recurring expenses still missing up to this month, as the
   * database does (generate_recurring_expenses).
   */
  const registerRecurring = (centre: string) => {
    const month = currentMonth();
    const handled = { ...store.recurringMonths?.[centre] };
    const before = JSON.stringify(handled);
    const expenses = store.centres[centre].expenses ?? [];
    const due = (store.centres[centre]["recurring-expenses"] ?? []).filter(
      (item) => (handled[item.id] ?? "") < month,
    );
    for (const item of due) {
      const until = handled[item.id];
      if (!item.active) {
        // Paused: resuming it registers the month it is resumed in.
        const previous = shiftMonth(month, -1);
        handled[item.id] = until && until > previous ? until : previous;
        continue;
      }
      const registered = expenses
        .filter((entry) => entry.recurring_expense_id === item.id)
        .map((entry) => String(entry.due_date).slice(0, 7))
        .sort();
      // It starts with the expense registered together with it.
      if (!registered.length && !until) continue;
      const from = [
        registered[0] ?? "",
        until ? shiftMonth(until, 1) : "",
        shiftMonth(month, -11),
      ].sort()[2];
      for (const missing of monthsOf({ from, to: month }))
        if (!registered.includes(missing))
          write(centre, "expenses", [
            ...store.centres[centre].expenses,
            {
              id: generateId(findCollection("expenses")!),
              title: item.title,
              category: item.category,
              supplier: item.supplier,
              amount: item.amount,
              due_date: dayOfMonth(missing, item.day_of_month),
              paid_date: null,
              payment_method: "",
              reference: "",
              recurring_expense_id: item.id,
              status: "expected",
              reason: "",
              note: "",
              notes: "",
              documents: [],
            },
          ]);
      handled[item.id] = month;
    }
    if (JSON.stringify(handled) === before) return;
    store.recurringMonths = { ...store.recurringMonths, [centre]: handled };
    save();
  };

  /** Server-maintained centre counter (clients may lack write access to centres). */
  const adjustStudentCount = (centre: string | null, delta: number) => {
    if (centre === null) return;
    write(
      null,
      "centres",
      store.organisation.centres.map((item) =>
        item.id === centre && typeof item.student_count === "number"
          ? { ...item, student_count: Math.max(0, item.student_count + delta) }
          : item,
      ),
    );
  };

  const parseBody = (request: MockRequest) => {
    try {
      return { body: JSON.parse(request.body ?? "") as unknown };
    } catch {
      return { error: "The request body must be valid JSON." };
    }
  };

  /** The item as the database keeps it, with the fields it writes itself. */
  const asStored = (
    collection: Collection,
    centre: string | null,
    item: WireItem,
    previous?: WireItem,
  ): WireItem => {
    if (collection.name === "users") {
      const { last_login_at: _sent, ...rest } = item;
      return previous?.last_login_at
        ? { ...rest, last_login_at: previous.last_login_at }
        : rest;
    }
    if (centre === null) return item;
    if (collection.name === "classes") return withTeacher(centre, item);
    if (collection.name === "user-invitations") {
      const { emailed_at: _emailed, ...rest } = item;
      return {
        ...rest,
        centre_id: centre,
        ...(previous?.emailed_at ? { emailed_at: previous.emailed_at } : {}),
      };
    }
    return collection.centreField
      ? { ...item, [collection.centreField]: centre }
      : item;
  };

  const createItem = (
    request: MockRequest,
    url: URL,
    collection: Collection,
    centre: string | null,
    flowId: string,
  ) => {
    const key = header(request, "Idempotency-Key");
    const replayKey = key && `${url.pathname} ${key}`;
    if (replayKey && idempotent.has(replayKey)) {
      const replay = idempotent.get(replayKey)!;
      return { ...replay, headers: { ...replay.headers, "X-Flow-ID": flowId } };
    }
    const parsed = parseBody(request);
    if (parsed.error) return badRequest(flowId, parsed.error);
    const invalid = validateItem(collection, null, parsed.body);
    if (invalid) return badRequest(flowId, invalid);
    const body = parsed.body as Record<string, unknown>;
    const items = bucket(centre)[collection.name];
    let id: string;
    if (hasServerIds(collection)) id = generateId(collection);
    else {
      id = body.id as string;
      if (items.some((entry) => entry.id === id))
        return problem(flowId, {
          title: "Conflict",
          status: 409,
          detail: `An item with id "${id}" already exists. Use PUT or PATCH to replace it.`,
        });
    }
    const item = asStored(collection, centre, { ...body, id } as WireItem);
    write(
      centre,
      collection.name,
      collection.prepend ? [item, ...items] : [...items, item],
    );
    const location = new URL(url);
    location.search = "";
    location.pathname = `${location.pathname.replace(/\/$/, "")}/${encodeURIComponent(id)}`;
    const response = respond(flowId, 201, item, {
      Location: location.toString(),
    });
    if (replayKey) idempotent.set(replayKey, response);
    return response;
  };

  const replaceItem = (
    request: MockRequest,
    collection: Collection,
    centre: string | null,
    id: string,
    flowId: string,
    url: URL,
    patch: boolean,
  ) => {
    const items = bucket(centre)[collection.name];
    const index = items.findIndex((entry) => entry.id === id);
    if (index < 0) return notFound(flowId, url);
    const parsed = parseBody(request);
    if (parsed.error) return badRequest(flowId, parsed.error);
    if (patch && !isObject(parsed.body))
      return badRequest(flowId, "A merge patch must be a JSON object.");
    const candidate = patch
      ? mergePatch(items[index], parsed.body)
      : parsed.body;
    const invalid = validateItem(collection, id, candidate);
    if (invalid) return badRequest(flowId, invalid);
    const item = asStored(
      collection,
      centre,
      { ...(candidate as object), id } as WireItem,
      items[index],
    );
    write(
      centre,
      collection.name,
      items.map((entry, position) => (position === index ? item : entry)),
    );
    return respond(flowId, 200, item);
  };

  const tuitionCharge = (centre: string, id: string) =>
    runListView(
      LIST_VIEWS["tuition-charges"],
      viewContext(centre, { sort: null, q: "", filters: {} }),
    )?.find((item) => item.id === id) ?? null;

  // ------------------------------------------------------------------------
  // Centre managers and platform administration
  // ------------------------------------------------------------------------

  const allInvitations = () =>
    Object.entries(store.centres).flatMap(([centre, data]) =>
      (data["user-invitations"] ?? []).map((item) => ({
        ...item,
        centre_id: centre,
      })),
    );

  /** Emails an invitation as the send-invitation Edge Function does. */
  const emailInvitation = (flowId: string, centre: string, id: string) => {
    const invitations = store.centres[centre]["user-invitations"] ?? [];
    const invitation = invitations.find((item) => item.id === id)!;
    const settings = (store.centres[centre]["centre-settings"] ?? []).find(
      (item) => item.id === "default",
    );
    const notReady = invitationSetupError(
      settings?.receipt_email_from,
      !!credentials.get(centre)?.resend.configured,
    );
    if (notReady)
      return problem(flowId, {
        title: "Email not configured",
        status: 409,
        detail: notReady,
      });
    const sentAt = isoSeconds(Date.now());
    store.centres[centre]["user-invitations"] = invitations.map((item) =>
      item.id === id ? { ...item, emailed_at: sentAt } : item,
    );
    save();
    return respond(flowId, 201, {
      status: "sent",
      to: String(invitation.email),
      sent_at: sentAt,
    });
  };

  const rolesOf = (item: WireItem | undefined) =>
    ((item?.centre_roles ?? {}) as Record<string, string>) || {};

  /**
   * Rules the database enforces with triggers: only platform administrators
   * grant or take away the Gestor principal role, or change the email or the
   * status of someone who holds it.
   */
  const accessViolation = (
    request: MockRequest,
    collection: Collection,
    centre: string | null,
    id: string | undefined,
    self: AuthUser,
  ): Problem | null => {
    const method = request.method.toUpperCase();
    const parsed = method === "DELETE" ? { body: {} } : parseBody(request);
    if (parsed.error !== undefined || !isObject(parsed.body)) return null;
    const body = parsed.body as Record<string, unknown>;
    const forbidden = (detail: string): Problem => ({
      type: PROBLEM_TYPES.roleNotPermitted,
      title: "Role not permitted",
      status: 403,
      detail,
    });
    if (collection.name === "user-invitations") {
      const existing = bucket(centre)["user-invitations"].find(
        (item) => item.id === id,
      );
      return body.role_id === "gestor" || existing?.role_id === "gestor"
        ? forbidden(
            "Only platform administrators invite the Gestores principais.",
          )
        : null;
    }
    const before =
      id === undefined
        ? undefined
        : store.organisation.users.find((user) => user.id === id);
    const after: Record<string, string> =
      method === "DELETE"
        ? {}
        : ((method === "PATCH" && body.centre_roles === undefined
            ? rolesOf(before)
            : body.centre_roles) as Record<string, string>) || {};
    const previous = rolesOf(before);
    for (const slug of new Set([
      ...Object.keys(previous),
      ...Object.keys(after),
    ]))
      if (
        previous[slug] !== after[slug] &&
        (previous[slug] === "gestor" || after[slug] === "gestor")
      )
        return forbidden(
          `Only platform administrators choose the Gestores principais of centre ${slug}.`,
        );
    const changed = (key: "email" | "status") =>
      (method === "PUT" || body[key] !== undefined) &&
      String(body[key] ?? "").toLowerCase() !==
        String(before?.[key] ?? "").toLowerCase();
    if (
      before &&
      before.id !== self.id &&
      Object.values(previous).includes("gestor") &&
      (changed("email") || changed("status"))
    )
      return forbidden(
        "Only platform administrators change the email or status of a Gestor principal.",
      );
    return null;
  };

  /**
   * Makes `managers` the Gestores principais of a centre. Those no longer
   * listed stay as Secretaria; people without an account get an invitation.
   */
  const setCentreManagers = (
    centre: string,
    managers: ManagerRequest[],
    by: string,
  ) => {
    const emailOf = (item: WireItem) => String(item.email).toLowerCase();
    const listed = new Set(managers.map((manager) => manager.email));
    const users = store.organisation.users;
    const accounts = new Set(users.map(emailOf));
    write(
      null,
      "users",
      users.map((user) => {
        const role = rolesOf(user)[centre];
        const next = listed.has(emailOf(user))
          ? "gestor"
          : role === "gestor"
            ? "secretaria"
            : role;
        return next === role
          ? user
          : { ...user, centre_roles: { ...rolesOf(user), [centre]: next } };
      }),
    );
    const invitations = store.centres[centre]["user-invitations"];
    const pending = (email: string) =>
      invitations.find(
        (item) => item.role_id === "gestor" && emailOf(item) === email,
      );
    write(centre, "user-invitations", [
      ...managers
        .filter((manager) => !accounts.has(manager.email))
        .map(
          (manager) =>
            pending(manager.email) ?? {
              id: generateId(findCollection("user-invitations")!),
              email: manager.email,
              name: manager.name,
              role_id: "gestor",
              centre_id: centre,
              sent_at: isoSeconds(Date.now()),
              invited_by_name: by,
            },
        ),
      ...invitations.filter(
        (item) => item.role_id !== "gestor" && !listed.has(emailOf(item)),
      ),
    ]);
    const kept = new Set(
      store.centres[centre]["user-invitations"].map((item) => item.id),
    );
    for (const invitation of invitations)
      if (!kept.has(invitation.id)) settleInvitation(centre, invitation);
  };

  const adminCentreList = () =>
    adminCentres(
      store.organisation.centres,
      store.organisation.users,
      allInvitations(),
    );

  const adminRoute = (
    request: MockRequest,
    url: URL,
    segments: string[],
    flowId: string,
    user: AuthUser,
  ): MockResponse => {
    const method = request.method.toUpperCase();
    const [, name, id] = segments;
    const notAllowed = (allow: string) =>
      problem(
        flowId,
        {
          title: "Method Not Allowed",
          status: 405,
          detail: `${method} is not supported on ${url.pathname}.`,
        },
        { Allow: allow },
      );
    // Accessing a centre as its Gestor principal, and ending the access.
    if (
      name === "centres" &&
      segments.length === 4 &&
      segments[3] === "access"
    ) {
      if (method !== "POST") return notAllowed("POST");
      const centre = store.organisation.centres.find(
        (item) => item.id === id && item.status !== "archived",
      );
      if (!centre) return notFound(flowId, url);
      const email = user.email.toLowerCase();
      const previous = activeAccess(email);
      if (previous && previous.centre !== id)
        auditAccess(
          request,
          user,
          previous.centre,
          "Acesso de administrador terminado",
        );
      const now = Date.now();
      const access = {
        centre: id,
        started: now,
        expires: now + ADMIN_ACCESS_MS,
      };
      adminAccess.set(email, access);
      auditAccess(request, user, id, "Acesso de administrador iniciado");
      return respond(flowId, 200, {
        centre_id: id,
        started_at: isoSeconds(access.started),
        expires_at: isoSeconds(access.expires),
      });
    }
    if (name === "access" && segments.length === 2) {
      if (method !== "DELETE") return notAllowed("DELETE");
      const email = user.email.toLowerCase();
      const active = activeAccess(email);
      adminAccess.delete(email);
      if (active)
        auditAccess(
          request,
          user,
          active.centre,
          "Acesso de administrador terminado",
        );
      return respond(flowId, 204);
    }
    const centresCollection = findCollection("centres")!;
    const auditCentre = (centre: string, before?: WireItem) =>
      recordAudit(
        request,
        user,
        [centre],
        centresCollection,
        method,
        centre,
        before,
        store.organisation.centres.find((item) => item.id === centre),
      );
    if (
      name === "centres" &&
      segments.length === 6 &&
      segments[3] === "invitations" &&
      segments[5] === "email"
    ) {
      const pending = store.centres[id]?.["user-invitations"] ?? [];
      if (!pending.some((item) => item.id === segments[4]))
        return notFound(flowId, url);
      if (method !== "POST") return notAllowed("POST");
      return emailInvitation(flowId, id, segments[4]);
    }
    // Direct delivery of a centre's receipts: senders and credentials.
    if (name === "centres" && segments[3] === "receipt-delivery") {
      if (!store.centres[id]) return notFound(flowId, url);
      const settingsOf = () =>
        (store.centres[id]["centre-settings"] ?? []).find(
          (item) => item.id === "default",
        );
      const view = () => ({
        email_from: String(settingsOf()?.receipt_email_from ?? ""),
        whatsapp_from: String(settingsOf()?.receipt_whatsapp_from ?? ""),
        credentials: credentials.get(id) ?? EMPTY_CREDENTIALS,
      });
      if (segments.length === 4) {
        if (method === "GET") return respond(flowId, 200, view());
        if (method !== "PUT") return notAllowed("GET, PUT");
        const parsed = parseBody(request);
        if (parsed.error !== undefined) return badRequest(flowId, parsed.error);
        const valid = validateSenders(parsed.body);
        if (valid.ok !== true)
          return badRequest(flowId, (valid as { detail: string }).detail);
        const { email_from, whatsapp_from } = valid.value;
        const current = settingsOf() ?? { id: "default" };
        write(id, "centre-settings", [
          ...(store.centres[id]["centre-settings"] ?? []).filter(
            (item) => item.id !== "default",
          ),
          {
            ...current,
            id: "default",
            receipt_email_from: email_from,
            receipt_whatsapp_from: whatsapp_from,
            ...(email_from ? {} : { receipt_email_enabled: false }),
            ...(whatsapp_from ? {} : { receipt_whatsapp_enabled: false }),
          } as WireItem,
        ]);
        return respond(flowId, 200, view());
      }
      if (segments.length === 6 && segments[4] === "credentials") {
        const provider = segments[5];
        if (provider !== "resend" && provider !== "twilio")
          return notFound(flowId, url);
        const current = credentials.get(id) ?? EMPTY_CREDENTIALS;
        if (method === "DELETE") {
          const cleared = { configured: false, hint: "", updated_at: null };
          credentials.set(id, { ...current, [provider]: cleared });
          return respond(flowId, 200, cleared);
        }
        if (method !== "PUT") return notAllowed("PUT, DELETE");
        const parsed = parseBody(request);
        if (parsed.error !== undefined) return badRequest(flowId, parsed.error);
        const valid = validateCredentials(provider, parsed.body);
        if (valid.ok !== true)
          return badRequest(flowId, (valid as { detail: string }).detail);
        const status = {
          configured: true,
          hint: credentialHint(provider, valid.value),
          updated_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
        };
        credentials.set(id, { ...current, [provider]: status });
        return respond(flowId, 200, status);
      }
      return notFound(flowId, url);
    }
    if (name === "centres" && segments.length === 2) {
      if (method === "GET") {
        const items = adminCentreList();
        return respond(flowId, 200, { items, total: items.length });
      }
      if (method !== "POST") return notAllowed("GET, POST");
      const parsed = parseBody(request);
      if (parsed.error !== undefined) return badRequest(flowId, parsed.error);
      const split = splitCentreBody(parsed.body, true);
      if ("error" in split) return badRequest(flowId, split.error);
      const invalid = validateItem(centresCollection, null, split.centre);
      if (invalid) return badRequest(flowId, invalid);
      const centreId = String(split.centre.id);
      if (store.organisation.centres.some((item) => item.id === centreId))
        return problem(flowId, {
          title: "Conflict",
          status: 409,
          detail: `An item with id "${centreId}" already exists.`,
        });
      write(null, "centres", [
        ...store.organisation.centres,
        { ...split.centre, id: centreId } as WireItem,
      ]);
      setCentreManagers(centreId, split.managers!, user.name);
      auditCentre(centreId);
      return respond(
        flowId,
        201,
        adminCentreList().find((item) => item.id === centreId),
      );
    }
    if (name === "centres" && segments.length === 3) {
      if (method !== "PUT") return notAllowed("PUT");
      const before = store.organisation.centres.find((item) => item.id === id);
      if (!before) return notFound(flowId, url);
      const parsed = parseBody(request);
      if (parsed.error !== undefined) return badRequest(flowId, parsed.error);
      const split = splitCentreBody(parsed.body, false);
      if ("error" in split) return badRequest(flowId, split.error);
      const invalid = validateItem(centresCollection, id, split.centre);
      if (invalid) return badRequest(flowId, invalid);
      write(
        null,
        "centres",
        store.organisation.centres.map((item) =>
          item.id === id ? ({ ...split.centre, id } as WireItem) : item,
        ),
      );
      if (split.managers) setCentreManagers(id, split.managers, user.name);
      auditCentre(id, before);
      return respond(
        flowId,
        200,
        adminCentreList().find((item) => item.id === id),
      );
    }
    if (name === "audit-events" && segments.length === 2) {
      if (method !== "GET") return notAllowed("GET");
      const view = LIST_VIEWS["audit-events"];
      const request = parseListRequest(url.searchParams, view);
      if ("error" in request) return badRequest(flowId, request.error);
      const wire: WireData = {
        "audit-events": Object.entries(store.centres).flatMap(
          ([centre, data]) =>
            (data["audit-events"] ?? []).map((item) => ({
              ...item,
              centre_id: centre,
            })),
        ),
      };
      const domain = assemble(wire);
      const items =
        runListView(view, {
          data: domain,
          wire,
          ops: domain.operations,
          query: request.query,
          pathParams: {},
        }) ?? [];
      const { limit, offset } = request;
      return respond(
        flowId,
        200,
        buildPage(
          url,
          items.slice(offset, offset + limit),
          items.length,
          request,
        ),
      );
    }
    return notFound(flowId, url);
  };

  const handle = (request: MockRequest): MockResponse => {
    const flowId = header(request, "X-Flow-ID") || crypto.randomUUID();
    const url = new URL(request.url, "http://localhost");
    const marker = url.pathname.indexOf("/api/");
    const segments = (
      marker < 0 ? "" : url.pathname.slice(marker + "/api/".length)
    )
      .split("/")
      .filter(Boolean)
      .map(decodeURIComponent);
    const method = request.method.toUpperCase();
    const missing = () => notFound(flowId, url);
    const notAllowed = (allow: string) =>
      problem(
        flowId,
        {
          title: "Method Not Allowed",
          status: 405,
          detail: `${method} is not supported on ${url.pathname}.`,
        },
        { Allow: allow },
      );

    if (segments[0] === "admin") {
      const auth = authenticate(request, flowId);
      if (auth.error) return auth.error;
      if (!auth.result.admin)
        return problem(flowId, {
          type: PROBLEM_TYPES.roleNotPermitted,
          title: "Role not permitted",
          status: 403,
          detail: `${method} ${url.pathname} requires a platform administrator.`,
          required_roles: ["admin"],
        });
      return adminRoute(request, url, segments, flowId, auth.result.user);
    }

    const isSelf = segments.length === 2 && segments.join("/") === "users/self";
    const isLastCentre = segments.join("/") === "users/self/last-centre";
    const scoped = segments[0] === "centres" && segments.length >= 3;
    const centre = scoped ? segments[1] : null;
    const rest = scoped ? segments.slice(2) : segments;
    const isClassStudents =
      scoped &&
      rest.length === 3 &&
      rest[0] === "classes" &&
      rest[2] === "students";
    const isStudentHistory =
      scoped &&
      rest.length === 3 &&
      rest[0] === "students" &&
      (rest[2] === "attendance-history" || rest[2] === "academic-history");
    const readOnly =
      scoped && rest.length <= 2 && DERIVED_COLLECTIONS.includes(rest[0]);
    const isDashboard = scoped && rest.length === 1 && rest[0] === "dashboard";
    const isReport = scoped && rest.length === 2 && rest[0] === "reports";
    const isScan = scoped && rest.length === 1 && rest[0] === "document-scans";
    const isDelivery =
      scoped && rest.length === 1 && rest[0] === "receipt-deliveries";
    const isInvitationEmail =
      scoped &&
      rest.length === 3 &&
      rest[0] === "user-invitations" &&
      rest[2] === "email";
    const isCredentials =
      scoped &&
      rest[0] === "messaging-credentials" &&
      rest.length >= 1 &&
      rest.length <= 2;
    const candidate =
      !isSelf && rest.length >= 1 && rest.length <= 2
        ? findCollection(rest[0])
        : undefined;
    const collection =
      candidate && (candidate.scope === "centre") === scoped
        ? candidate
        : undefined;
    if (
      !isSelf &&
      !isLastCentre &&
      !isClassStudents &&
      !isStudentHistory &&
      !readOnly &&
      !isDashboard &&
      !isReport &&
      !isScan &&
      !isDelivery &&
      !isInvitationEmail &&
      !isCredentials &&
      !collection
    )
      return missing();

    const auth = authenticate(request, flowId);
    if (auth.error) return auth.error;
    const isWrite = method !== "GET";

    if (isSelf) {
      if (method !== "GET") return notAllowed("GET");
      const { user, centres, admin } = auth.result;
      const access = (auth.result as { access?: unknown }).access;
      const last = store.lastCentres?.[user.id];
      return respond(flowId, 200, {
        ...user,
        admin,
        ...(centres.some((item) => item.slug === last)
          ? { last_centre: last }
          : {}),
        ...(access ? { access } : {}),
        centres: centres.map(({ slug, ...centre }) => ({
          id: slug,
          ...centre,
        })),
      });
    }

    if (isLastCentre) {
      if (method !== "PUT") return notAllowed("PUT");
      const parsed = parseBody(request);
      if (parsed.error !== undefined) return badRequest(flowId, parsed.error);
      const { user, centres } = auth.result;
      const wanted = isObject(parsed.body) ? parsed.body.centre_id : undefined;
      if (typeof wanted !== "string")
        return badRequest(flowId, "centre_id is required.");
      // Not a centre an administrator is only accessing.
      if (
        !centres.some(
          (item) => item.slug === wanted && !("access" in item && item.access),
        )
      )
        return problem(flowId, {
          type: PROBLEM_TYPES.centreAccessDenied,
          title: "Centre access denied",
          status: 403,
          detail: `The account has no role in the learning centre "${wanted}".`,
          centre_id: wanted,
        });
      store.lastCentres = { ...store.lastCentres, [user.id]: wanted };
      save();
      return respond(flowId, 204);
    }

    if (centre !== null) {
      if (!store.centres[centre]) return missing();
      if (!auth.result.centres.some((item) => item.slug === centre))
        return problem(flowId, {
          type: PROBLEM_TYPES.centreAccessDenied,
          title: "Centre access denied",
          status: 403,
          detail: `The account has no role in the learning centre "${centre}".`,
          centre_id: centre,
        });
    }

    if (
      (isClassStudents ||
        isStudentHistory ||
        readOnly ||
        isDashboard ||
        isReport ||
        collection?.readOnly) &&
      isWrite
    )
      return notAllowed("GET");
    if (isScan && method !== "POST") return notAllowed("POST");
    if ((isDelivery || isInvitationEmail) && method !== "POST")
      return notAllowed("POST");
    if (isCredentials) {
      if (rest.length === 1 && method !== "GET") return notAllowed("GET");
      if (rest.length === 2 && method !== "PUT" && method !== "DELETE")
        return notAllowed("PUT, DELETE");
    }

    const resource = isClassStudents ? "class-students" : rest[0];
    const roleCentre =
      centre ?? (resource === "centres" && rest.length === 2 ? rest[1] : null);
    const roles = auth.result.centres
      .filter((item) => roleCentre === null || item.slug === roleCentre)
      .map((item) => item.role)
      .concat(auth.result.admin ? ["admin"] : []);
    const permitted = ROLE_SCOPES[resource]?.[isWrite ? "write" : "read"] ?? [];
    if (!roles.some((role) => (permitted as readonly string[]).includes(role)))
      return problem(flowId, {
        type: PROBLEM_TYPES.roleNotPermitted,
        title: "Role not permitted",
        status: 403,
        detail: `${method} ${url.pathname} requires one of the roles: ${permitted.join(", ") || "none"}.`,
        required_roles: [...permitted],
      });

    if (
      centre !== null &&
      !isWrite &&
      roles.some((role) =>
        (ROLE_SCOPES.expenses.write as readonly string[]).includes(role),
      )
    )
      registerRecurring(centre);

    if (isCredentials) {
      const current = credentials.get(centre!) ?? EMPTY_CREDENTIALS;
      if (rest.length === 1) return respond(flowId, 200, current);
      const provider = rest[1];
      if (provider !== "resend" && provider !== "twilio") return missing();
      if (method === "DELETE") {
        const cleared = { configured: false, hint: "", updated_at: null };
        credentials.set(centre!, { ...current, [provider]: cleared });
        return respond(flowId, 200, cleared);
      }
      const parsed = parseBody(request);
      if (parsed.error !== undefined) return badRequest(flowId, parsed.error);
      const valid = validateCredentials(provider, parsed.body);
      if (valid.ok !== true)
        return badRequest(flowId, (valid as { detail: string }).detail);
      const status = {
        configured: true,
        hint: credentialHint(provider as MessagingProvider, valid.value),
        updated_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      };
      credentials.set(centre!, { ...current, [provider]: status });
      return respond(flowId, 200, status);
    }

    if (isInvitationEmail) {
      const invitation = (
        store.centres[centre!]["user-invitations"] ?? []
      ).find((item) => item.id === rest[1]);
      if (!invitation) return missing();
      if (invitation.role_id === "gestor" && !auth.result.admin)
        return problem(flowId, {
          type: PROBLEM_TYPES.roleNotPermitted,
          title: "Role not permitted",
          status: 403,
          detail:
            "Only platform administrators invite the Gestores principais.",
        });
      return emailInvitation(flowId, centre!, rest[1]);
    }

    if (isDelivery) {
      const parsed = parseBody(request);
      if (parsed.error !== undefined) return badRequest(flowId, parsed.error);
      const valid = validateDeliveryRequest(parsed.body);
      if (valid.ok !== true)
        return badRequest(flowId, (valid as { detail: string }).detail);
      const settings = (scopedWire(centre!)["centre-settings"] ?? []).find(
        (item) => item.id === "default",
      );
      const provider = PROVIDER_OF[valid.value.channel];
      const notReady =
        channelSettingsError(valid.value.channel, settings) ||
        (credentials.get(centre!)?.[provider].configured
          ? ""
          : `The ${provider} credentials are not configured for this centre.`);
      if (notReady)
        return problem(flowId, {
          title: "Receipt delivery not configured",
          status: 409,
          detail: notReady,
        });
      const result = {
        channel: valid.value.channel,
        to: valid.value.to,
        status: "sent" as const,
        sent_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
        provider_message_id: `mock-${provider}-${deliveries.length + 1}`,
      };
      deliveries.push({
        ...result,
        receipt_number: valid.value.receipt_number,
      });
      return respond(flowId, 201, result);
    }

    if (isScan) {
      if (url.search)
        return badRequest(flowId, "Query parameters are not supported.");
      const parsed = parseBody(request);
      if (parsed.error !== undefined) return badRequest(flowId, parsed.error);
      const outcome = scanDocument(parsed.body);
      if ("result" in outcome) return respond(flowId, 200, outcome.result);
      return outcome.status === 422
        ? problem(flowId, {
            type: PROBLEM_TYPES.unreadableDocument,
            title: "Unreadable document",
            status: 422,
            detail: outcome.detail,
          })
        : badRequest(flowId, outcome.detail);
    }

    if (isDashboard || isReport) {
      const allowed = isDashboard
        ? ["teacher_name", "teacher_id"]
        : ["from", "to"];
      for (const name of url.searchParams.keys())
        if (!allowed.includes(name))
          return badRequest(
            flowId,
            `Query parameter "${name}" is not supported.`,
          );
      const domain = assemble(scopedWire(centre!));
      if (isDashboard) {
        const teacherName = url.searchParams.get("teacher_name") ?? "";
        if (teacherName.length > 120)
          return badRequest(
            flowId,
            "teacher_name must have between 1 and 120 characters.",
          );
        const teacherId = url.searchParams.get("teacher_id") ?? "";
        if (teacherId.length > 60)
          return badRequest(flowId, "teacher_id is too long.");
        return respond(
          flowId,
          200,
          buildDashboard(domain, centre!, {
            teacherName: teacherName || undefined,
            teacherId: teacherId || undefined,
          }),
        );
      }
      if (!(REPORT_IDS as readonly string[]).includes(rest[1]))
        return missing();
      const period = reportPeriod(
        url.searchParams.get("from") ?? undefined,
        url.searchParams.get("to") ?? undefined,
      );
      if (typeof period === "string") return badRequest(flowId, period);
      return respond(
        flowId,
        200,
        buildReport(domain, centre!, rest[1] as ReportId, period),
      );
    }

    if (isClassStudents)
      return listItems(url, "class-students", flowId, centre, {
        class_id: rest[1],
      });

    if (isStudentHistory) {
      if (url.search)
        return badRequest(flowId, "Query parameters are not supported.");
      const wire = scopedWire(centre!);
      const student = (wire.students ?? []).find((item) => item.id === rest[1]);
      if (!student) return missing();
      return respond(
        flowId,
        200,
        rest[2] === "academic-history"
          ? academicHistory(wire, student)
          : attendanceHistory(wire["attendance-marks"] ?? [], student.id),
      );
    }

    if (readOnly) {
      if (rest.length === 1) return listItems(url, rest[0], flowId, centre);
      const item = tuitionCharge(centre!, rest[1]);
      return item ? respond(flowId, 200, item) : missing();
    }

    const target = collection!;
    if (
      isWrite &&
      !auth.result.admin &&
      (target.name === "users" || target.name === "user-invitations")
    ) {
      const violation = accessViolation(
        request,
        target,
        centre,
        rest[1],
        auth.result.user,
      );
      if (violation) return problem(flowId, violation);
    }
    const audited = (
      response: MockResponse,
      id: string,
      before?: WireItem,
    ): MockResponse => {
      if (response.status >= 200 && response.status < 300) {
        const after = response.body;
        recordAudit(
          request,
          auth.result.user,
          auditCentres(target, centre, id, before, after, auth.result.centres),
          target,
          method,
          id,
          before,
          after,
        );
      }
      return response;
    };
    if (rest.length === 1) {
      if (method === "GET") return listItems(url, target.name, flowId, centre);
      if (method === "POST") {
        const countBefore = bucket(centre)[target.name]?.length ?? 0;
        const created = createItem(request, url, target, centre, flowId);
        const body = created.body as WireItem | undefined;
        // Idempotent replays answer 201 without creating anything.
        if (
          target.name === "students" &&
          (bucket(centre)[target.name]?.length ?? 0) > countBefore
        )
          adjustStudentCount(centre, 1);
        return created.status === 201 && body
          ? audited(created, body.id)
          : created;
      }
      return notAllowed("GET, POST");
    }

    const id = rest[1];
    const items = bucket(centre)[target.name];
    const before = items.find((entry) => entry.id === id);
    if (method === "GET")
      return before ? respond(flowId, 200, before) : missing();
    if (method === "PUT" || method === "PATCH")
      return audited(
        replaceItem(
          request,
          target,
          centre,
          id,
          flowId,
          url,
          method === "PATCH",
        ),
        id,
        before,
      );
    if (method === "DELETE") {
      if (!before) return missing();
      write(
        centre,
        target.name,
        items.filter((entry) => entry.id !== id),
      );
      if (target.name === "students") adjustStudentCount(centre, -1);
      if (target.name === "user-invitations") settleInvitation(centre!, before);
      return audited(respond(flowId, 204), id, before);
    }
    return notAllowed("GET, PUT, PATCH, DELETE");
  };

  return {
    handle,
    snapshot: () => structuredClone(store),
    sentReceipts: () => deliveries.map((item) => ({ ...item })),
    reset() {
      store = createInitialStore();
      idempotent.clear();
      credentials.clear();
      deliveries.length = 0;
      storage?.removeItem(MOCK_STORAGE_KEY);
    },
  };
}

export type MockServer = ReturnType<typeof createMockServer>;
