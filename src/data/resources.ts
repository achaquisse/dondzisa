import type { createSeedData } from "./seed.ts";
import {
  COLLECTION_SCHEMAS,
  ROLE_IDS,
  schemaViolations,
} from "./fieldRules.ts";
import type { RoleId } from "./fieldRules.ts";

type Seed = ReturnType<typeof createSeedData>;

export const GROUPS = ["records", "admin", "finance", "operations"] as const;

export type Group = (typeof GROUPS)[number];

export type ManagementData = {
  records: Omit<Seed["records"], "expenses" | "users">;
  admin: Seed["admin"];
  finance: Seed["finance"];
  operations: Record<string, any>;
};

export type WireItem = Record<string, unknown> & { id: string };

export type StudentImageChange = {
  studentId: string;
  documentId?: string;
  image: { data: string; content_type: string } | null;
};

export type WriteOperation =
  | {
      method: "POST";
      path: string;
      target: string;
      body: Record<string, unknown>;
      localId?: string;
      idempotencyKey: string;
    }
  | { kind?: never; method: "PUT"; path: string; body: WireItem }
  | {
      kind: "image";
      method: "PUT";
      path: string;
      body: { data: string; content_type: string };
    }
  | { method: "DELETE"; path: string };

export type Scope = "organisation" | "centre";

type Converter = (value: any) => any;

type FieldSpec = {
  wire: string;
  to?: Converter;
  from?: Converter;
  fields?: FieldMap;
};

type FieldMap = Record<string, string | FieldSpec>;

const camelToSnake = (key: string) =>
  key.replace(/[A-Z]/g, (char) => "_" + char.toLowerCase());

const snakeToCamel = (key: string) =>
  key.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase());

const isObject = (value: unknown): value is Record<string, any> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const CURRENCY = "MZN";

const money: Pick<FieldSpec, "to" | "from"> = {
  to: (value) =>
    typeof value === "number" ? { amount: value, currency: CURRENCY } : value,
  from: (value) =>
    isObject(value) && typeof value.amount === "number" ? value.amount : value,
};

const optional: Pick<FieldSpec, "to" | "from"> = {
  to: (value) => (value === "" ? null : value),
  from: (value) => (value === null ? "" : value),
};

const dayMonthYear: Pick<FieldSpec, "to" | "from"> = {
  to: (value) => {
    if (value === "") return null;
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value));
    return match ? `${match[3]}-${match[2]}-${match[1]}` : value;
  },
  from: (value) => {
    if (value === null) return "";
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
    return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
  },
};

const localDateTime: Pick<FieldSpec, "to" | "from"> = {
  to: (value) => {
    const match = /^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/.exec(String(value));
    return match ? `${match[1]}T${match[2]}:00` : value;
  },
  from: (value) => {
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}):00$/.exec(String(value));
    return match ? `${match[1]} ${match[2]}` : value;
  },
};

function createMapper(fields: FieldMap) {
  const specs = Object.fromEntries(
    Object.entries(fields).map(([key, spec]) => [
      key,
      typeof spec === "string" ? { wire: spec } : spec,
    ]),
  ) as Record<string, FieldSpec>;
  const reverse = Object.fromEntries(
    Object.entries(specs).map(([key, spec]) => [spec.wire, key]),
  );
  const nested = (value: unknown, spec: FieldSpec, toWire: boolean) => {
    if (!spec.fields) return value;
    const mapper = createMapper(spec.fields);
    const convert = toWire ? mapper.toWire : mapper.fromWire;
    if (Array.isArray(value))
      return value.map((item) => (isObject(item) ? convert(item) : item));
    return isObject(value) ? convert(value) : value;
  };
  return {
    toWire(value: Record<string, any>): Record<string, any> {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => {
          const spec = specs[key];
          if (!spec) return [camelToSnake(key), item];
          const converted = nested(item, spec, true);
          return [spec.wire, spec.to ? spec.to(converted) : converted];
        }),
      );
    },
    fromWire(value: Record<string, any>): Record<string, any> {
      return Object.fromEntries(
        Object.entries(value).map(([wire, item]) => {
          const key = reverse[wire];
          if (key === undefined) return [snakeToCamel(wire), item];
          const spec = specs[key];
          const converted = spec.from ? spec.from(item) : item;
          return [key, nested(converted, spec, false)];
        }),
      );
    },
  };
}

type Mapper = ReturnType<typeof createMapper>;

export type Collection = {
  name: string;
  group: Group;
  scope: Scope;
  idPrefix?: string;
  centreField?: string;
  prepend?: boolean;
  readOnly?: boolean;
  preload?: boolean;
  required: readonly string[];
  booleans?: readonly string[];
  extract(data: ManagementData): WireItem[];
  apply(data: ManagementData, items: WireItem[]): void;
};

const group = (data: ManagementData, name: Group) =>
  data[name] as Record<string, any>;

function listCollection(
  name: string,
  owner: Group,
  key: string,
  fields: FieldMap,
  options: Partial<
    Pick<
      Collection,
      | "prepend"
      | "required"
      | "scope"
      | "idPrefix"
      | "centreField"
      | "readOnly"
      | "preload"
    >
  > = {},
): Collection {
  const mapper = createMapper(fields);
  return {
    name,
    group: owner,
    scope: options.scope ?? "centre",
    idPrefix: options.idPrefix,
    centreField: options.centreField,
    required: options.required ?? [],
    prepend: options.prepend,
    readOnly: options.readOnly,
    preload: options.preload,
    extract: (data) =>
      (group(data, owner)[key] ?? []).map(mapper.toWire) as WireItem[],
    apply: (data, items) => {
      group(data, owner)[key] = items.map(mapper.fromWire);
    },
  };
}

const SINGLETON_ID = "default";

function singletonCollection(
  name: string,
  owner: Group,
  read: (data: ManagementData) => Record<string, any> | undefined,
  write: (data: ManagementData, value: Record<string, any> | undefined) => void,
  mapper: Mapper,
  scope: Scope,
): Collection {
  return {
    name,
    group: owner,
    scope,
    required: [],
    extract: (data) => {
      const value = read(data);
      return value === undefined
        ? []
        : [{ ...mapper.toWire(value), id: SINGLETON_ID }];
    },
    apply: (data, items) => {
      const item = items.find((entry) => entry.id === SINGLETON_ID);
      if (!item) return write(data, undefined);
      const { id: _id, ...rest } = item;
      write(data, mapper.fromWire(rest));
    },
  };
}

function operationCollection(
  name: string,
  key: string,
  value: { field: string; fields?: FieldMap } | { spread: FieldMap },
): Collection {
  const mapper = "spread" in value ? createMapper(value.spread) : null;
  const inner =
    "field" in value && value.fields ? createMapper(value.fields) : null;
  const wrap = (entry: unknown): Record<string, unknown> => {
    if (mapper && isObject(entry)) return mapper.toWire(entry);
    if ("field" in value) {
      if (!inner) return { [value.field]: entry };
      return {
        [value.field]: Array.isArray(entry)
          ? entry.map((item) => (isObject(item) ? inner.toWire(item) : item))
          : isObject(entry)
            ? inner.toWire(entry)
            : entry,
      };
    }
    return { value: entry };
  };
  const unwrap = (item: Record<string, any>): unknown => {
    const { id: _id, ...rest } = item;
    if (mapper) return mapper.fromWire(rest);
    if (!("field" in value)) return rest;
    const entry = rest[value.field];
    if (!inner) return entry;
    return Array.isArray(entry)
      ? entry.map((element) =>
          isObject(element) ? inner.fromWire(element) : element,
        )
      : isObject(entry)
        ? inner.fromWire(entry)
        : entry;
  };
  return {
    name,
    group: "operations",
    scope: "centre",
    required: "field" in value ? [value.field] : [],
    extract: (data) =>
      Object.entries(data.operations[key] ?? {}).map(([id, entry]) => ({
        ...wrap(entry),
        id,
      })),
    apply: (data, items) => {
      if (items.length)
        data.operations[key] = Object.fromEntries(
          items.map((item) => [item.id, unwrap(item)]),
        );
      else delete data.operations[key];
    },
  };
}

const waiverMapper = createMapper({ at: "waived_at", by: "waived_by_name" });

/**
 * Cancelled charges: the reasons are in `cancelled`; when, by whom and with
 * what note each one was cancelled, in `cancelMeta`.
 */
const waivedChargesCollection: Collection = {
  ...operationCollection("waived-charges", "cancelled", { field: "reason" }),
  extract: ({ operations }) =>
    Object.entries(operations.cancelled ?? {}).map(([id, reason]) => ({
      ...waiverMapper.toWire(operations.cancelMeta?.[id] ?? {}),
      reason,
      id,
    })),
  apply: ({ operations }, items) => {
    delete operations.cancelled;
    delete operations.cancelMeta;
    for (const { id, reason, ...meta } of items) {
      (operations.cancelled ??= {})[id] = reason;
      if (Object.keys(meta).length)
        (operations.cancelMeta ??= {})[id] = waiverMapper.fromWire(meta);
    }
  },
};

const classFields: FieldMap = {
  sd: "start_date",
  ed: "end_date",
  course: "course_id",
  time: "time_slot_label",
  days: "weekdays_label",
  prof: "teacher_name",
  profId: "teacher_id",
  cap: "capacity",
  n: "enrolled_count",
  start: "start_label",
  end: "end_label",
};

const classMapper = createMapper(classFields);

const classesCollection: Collection = {
  name: "classes",
  group: "records",
  scope: "centre",
  idPrefix: "t",
  required: ["archived"],
  booleans: ["archived"],
  extract: (data) =>
    [
      ...data.records.turmas.map((item) => ({
        ...classMapper.toWire(item),
        archived: false,
      })),
      ...data.records.pastTurmas.map((item) => ({
        ...classMapper.toWire(item),
        archived: true,
      })),
    ] as unknown as WireItem[],
  apply: (data, items) => {
    const split = (archived: boolean) =>
      items
        .filter((item) => Boolean(item.archived) === archived)
        .map(({ archived: _archived, ...item }) => {
          const turma = classMapper.fromWire(item);
          const room = data.records.rooms.find(
            (entry) => entry.name === turma.room,
          );
          return {
            ...turma,
            cap: room?.capacity || turma.cap,
          };
        }) as any[];
    data.records.turmas = split(false);
    data.records.pastTurmas = split(true);
  },
};

const centresMapper = createMapper({
  ini: "initials",
  n: "student_count",
  nt: "class_count",
  nu: "user_count",
  addr: "address",
  nuit: "tax_id",
  fee: { wire: "enrolment_fee", ...money },
  tuitionDueDay: "tuition_due_day",
  tuitionCutoffDay: "tuition_cutoff_day",
  tuitionPenaltyPercent: "tuition_penalty_percent",
  tuitionPenaltyAfterDays: "tuition_penalty_after_days",
  enrolmentFeeDueAtEnrollment: "enrolment_fee_due_at_enrollment",
});

const centresCollection: Collection = {
  name: "centres",
  group: "records",
  scope: "organisation",
  required: ["name"],
  extract: (data) =>
    data.records.tenants.map(({ slug, ...tenant }: Record<string, any>) => ({
      ...centresMapper.toWire(tenant),
      id: slug,
    })),
  apply: (data, items) => {
    data.records.tenants = items.map(({ id, ...item }) => {
      const tenant = centresMapper.fromWire(item);
      const name = String(tenant.name || "").trim() || id;
      return {
        ...tenant,
        ini:
          String(tenant.ini || "").trim() ||
          name
            .split(/\s+/)
            .map((word) => word[0])
            .join("")
            .slice(0, 2)
            .toUpperCase(),
        slug: id,
      };
    }) as any[];
  },
};

const counterMapper = createMapper({ value: "next_number" });
const centreSettingsMapper = createMapper({
  documentCapture: "document_capture",
  receiptEmail: "receipt_email_enabled",
  receiptEmailFrom: "receipt_email_from",
  receiptWhatsapp: "receipt_whatsapp_enabled",
  receiptWhatsappFrom: "receipt_whatsapp_from",
  receiptRecipient: "receipt_recipient",
  // What receipts show about the issuer (defaults: the centre's own data).
  issuerName: "receipt_issuer_name",
  issuerAddress: "receipt_issuer_address",
  issuerCity: "receipt_issuer_city",
  issuerPhone: "receipt_issuer_phone",
  issuerEmail: "receipt_issuer_email",
  issuerTaxId: "receipt_issuer_tax_id",
  issuerFooter: "receipt_footer",
  issuerLogo: "receipt_logo",
  // Tuition rules and fines (see tuition.ts).
  tuitionDueDay: "tuition_due_day",
  tuitionCutoffDay: "tuition_cutoff_day",
  tuitionSkipBeforeEnrolment: "tuition_skip_before_enrolment",
  tuitionSkipLateStartMonth: "tuition_skip_late_start_month",
  tuitionSkipEarlyEndMonth: "tuition_skip_early_end_month",
  finesEnabled: "fines_enabled",
  finePercent: "fine_percent",
  fineAfterDays: "fine_after_days",
  enrolmentFee: { wire: "enrolment_fee", ...money },
});

export const COLLECTIONS: readonly Collection[] = [
  centresCollection,
  listCollection(
    "courses",
    "records",
    "courses",
    {
      price: { wire: "price", ...money },
      unit: "price_unit_label",
      dur: "duration_label",
      months: "duration_months",
      levels: "levels_label",
    },
    { required: ["name"], idPrefix: "c" },
  ),
  listCollection(
    "rooms",
    "records",
    "rooms",
    {},
    { required: ["name"], idPrefix: "room" },
  ),
  // Before the classes, which may be assigned to somebody just invited: the
  // invitation gets its id from the server first.
  listCollection(
    "user-invitations",
    "admin",
    "invites",
    {
      role: "role_id",
      centre: "centre_id",
      sent: "sent_at",
      // Written by the server when the invitation is emailed.
      emailed: "emailed_at",
      by: "invited_by_name",
    },
    {
      prepend: true,
      required: ["email"],
      idPrefix: "i",
      centreField: "centre_id",
    },
  ),
  classesCollection,
  listCollection(
    "students",
    "records",
    "students",
    {
      g: "gender",
      birth: { wire: "birth_date", ...dayMonthYear },
      addr: "address",
      bi: "identity_document_number",
      turmas: "class_ids",
      years: "enrolment_years",
      yearsCancelled: "cancelled_enrolments",
    },
    { required: ["name"], idPrefix: "s" },
  ),
  listCollection(
    "roles",
    "admin",
    "roles",
    {
      desc: "description",
      system: "built_in",
      c: "colour_index",
      perms: "permissions",
    },
    { scope: "organisation", readOnly: true },
  ),
  listCollection(
    "users",
    "admin",
    "users",
    {
      cen: "centre_roles",
      last: "last_login_at",
      mfa: "mfa_enabled",
      auth: "sign_in_method",
      created: "created_label",
      pwChanged: "password_changed_label",
    },
    { required: ["email"], scope: "organisation", idPrefix: "u" },
  ),
  listCollection(
    "audit-events",
    "admin",
    "audit",
    {
      ts: { wire: "occurred_at", ...localDateTime },
      user: "user_name",
      act: "action",
      mod: "module_label",
      desc: "description",
      centre: "centre_id",
      before: "value_before",
      after: "value_after",
      ip: "ip_address",
      dev: "device_label",
    },
    {
      prepend: true,
      idPrefix: "a",
      centreField: "centre_id",
      readOnly: true,
      preload: false,
    },
  ),
  listCollection(
    "sign-ins",
    "admin",
    "signIns",
    {
      at: "signed_in_at",
      fingerprint: "token_fingerprint",
      issuedAt: "token_issued_at",
      expiresAt: "token_expires_at",
    },
    {
      prepend: true,
      scope: "organisation",
      idPrefix: "l",
      readOnly: true,
      preload: false,
    },
  ),
  // Before the expenses, which name it: a new one gets its id first.
  listCollection(
    "recurring-expenses",
    "finance",
    "R",
    {
      cat: "category",
      amt: { wire: "amount", ...money },
      day: "day_of_month",
      method: "payment_method",
      vari: "variable_amount",
      start: "start_month",
    },
    { idPrefix: "r" },
  ),
  listCollection(
    "expenses",
    "finance",
    "L",
    {
      docs: "documents",
      ref: "reference",
      cat: "category",
      amt: { wire: "amount", ...money },
      due: { wire: "due_date", ...optional },
      paid: { wire: "paid_date", ...optional },
      method: "payment_method",
      recId: { wire: "recurring_expense_id", ...optional },
    },
    { idPrefix: "x" },
  ),
  operationCollection("student-enrollments", "enr", {
    field: "enrollments",
    fields: {
      id: "class_id",
      st: "status",
      date: "status_date_label",
      from: "transferred_from_label",
      fromId: "transferred_from_class_id",
      tdate: "transfer_date_label",
      since: "enrolled_on",
    },
  }),
  operationCollection("attendance-marks", "att", { field: "status" }),
  // Grades of a student in a class ("scores", see data/assessment.ts) and the
  // certificate issued once they passed.
  operationCollection("grade-entries", "grades", {
    spread: { scores: "scores", cert: "certificate" },
  }),
  operationCollection("paid-charges", "paid", { field: "paid" }),
  operationCollection("charge-receipts", "payInfo", {
    spread: {
      ref: "reference",
      date: "payment_date_label",
      no: "receipt_number",
      by: "registered_by_name",
      emailTo: "email_sent_to",
      emailAt: "email_sent_at",
      waTo: "whatsapp_sent_to",
      waAt: "whatsapp_sent_at",
      fine: { wire: "fine_amount", ...money },
      gross: { wire: "charged_amount", ...money },
    },
  }),
  waivedChargesCollection,
  operationCollection("charge-discounts", "disc", {
    spread: {
      pct: "discount_percent",
      amt: "discount_amount",
      reason: "reason",
      by: "granted_by_name",
      date: "granted_on_label",
    },
  }),
  operationCollection("payment-reversals", "unpaid", { field: "reason" }),
  operationCollection("exam-grades", "exam", { field: "grade" }),
  operationCollection("continuous-assessments", "evals", { field: "scores" }),
  operationCollection("student-documents", "docsL", {
    field: "documents",
    fields: {
      documentType: "document_type",
      capturedAt: "captured_at",
      validUntil: "valid_until",
    },
  }),
  operationCollection("class-cancellations", "cancelledT", {
    field: "cancelled",
  }),
  singletonCollection(
    "receipt-counters",
    "operations",
    (data) =>
      data.operations.rc === undefined
        ? undefined
        : { value: data.operations.rc },
    (data, value) => {
      if (value === undefined) delete data.operations.rc;
      else data.operations.rc = value.value;
    },
    counterMapper,
    "centre",
  ),
  // Per-centre preferences the Gestor principal manages (centres themselves
  // are written only by platform administrators).
  singletonCollection(
    "centre-settings",
    "operations",
    (data) => data.operations.cs,
    (data, value) => {
      if (value === undefined) delete data.operations.cs;
      else data.operations.cs = value;
    },
    centreSettingsMapper,
    "centre",
  ),
];

export const COLLECTION_NAMES = COLLECTIONS.map((item) => item.name);

export function findCollection(name: string): Collection | undefined {
  return COLLECTIONS.find((item) => item.name === name);
}

export type WireData = Record<string, WireItem[]>;

export function disassemble(data: ManagementData): WireData {
  return Object.fromEntries(
    COLLECTIONS.map((collection) => [
      collection.name,
      collection.extract(data),
    ]),
  );
}

export function assemble(wire: WireData): ManagementData {
  const data = {
    records: {
      tenants: [],
      courses: [],
      rooms: [],
      turmas: [],
      pastTurmas: [],
      students: [],
    },
    admin: {
      roles: [],
      users: [],
      invites: [],
      audit: [],
      signIns: [],
    },
    finance: { L: [], R: [] },
    operations: {},
  } as unknown as ManagementData;
  for (const collection of COLLECTIONS)
    collection.apply(data, wire[collection.name] ?? []);
  return data;
}

export const isPreloaded = (collection: Collection) =>
  collection.preload !== false;

export const ORGANISATION_COLLECTIONS = COLLECTIONS.filter(
  (item) => item.scope === "organisation",
);

export const CENTRE_COLLECTIONS = COLLECTIONS.filter(
  (item) => item.scope === "centre",
);

export const centrePath = (centre: string) =>
  `/centres/${encodeURIComponent(centre)}`;

export const collectionPath = (collection: Collection, centre: string) =>
  (collection.scope === "centre" ? centrePath(centre) : "") +
  `/${collection.name}`;

export const itemPath = (collection: Collection, centre: string, id: string) =>
  `${collectionPath(collection, centre)}/${encodeURIComponent(id)}`;

export const listPath = (path: string, centre: string) =>
  ORGANISATION_COLLECTIONS.some(
    (collection) =>
      path === `/${collection.name}` || path.startsWith(`/${collection.name}/`),
  )
    ? path
    : centrePath(centre) + path;

export const hasServerIds = (collection: Collection) =>
  collection.idPrefix !== undefined;

export function diffManagementData(
  previous: ManagementData,
  changes: Partial<ManagementData>,
  centre: string,
): WriteOperation[] {
  const next = { ...previous, ...changes } as ManagementData;
  const operations: WriteOperation[] = [];
  for (const collection of COLLECTIONS) {
    if (collection.readOnly || changes[collection.group] === undefined)
      continue;
    const owner = (item: WireItem) => {
      const value = collection.centreField
        ? item[collection.centreField]
        : undefined;
      return typeof value === "string" && value ? value : centre;
    };
    const before = new Map(
      collection.extract(previous).map((item) => [item.id, item]),
    );
    const after = collection.extract(next);
    const seen = new Set<string>();
    for (const item of after) {
      if (typeof item.id !== "string" || !item.id || seen.has(item.id))
        continue;
      seen.add(item.id);
      const old = before.get(item.id);
      const path = itemPath(collection, owner(item), item.id);
      if (!old) {
        const { id, ...rest } = item;
        operations.push({
          method: "POST",
          path,
          target: collectionPath(collection, owner(item)),
          body: hasServerIds(collection) ? rest : item,
          ...(hasServerIds(collection) ? { localId: id } : {}),
          idempotencyKey: crypto.randomUUID(),
        });
      } else if (JSON.stringify(old) !== JSON.stringify(item))
        operations.push({ method: "PUT", path, body: item });
    }
    for (const [id, item] of before)
      if (typeof id === "string" && id && !seen.has(id))
        operations.push({
          method: "DELETE",
          path: itemPath(collection, owner(item), id),
        });
  }
  return operations;
}

export function validateItem(
  collection: Collection,
  id: string | null,
  body: unknown,
): string | null {
  if (!isObject(body)) return "The request body must be a JSON object.";
  if (id !== null && body.id !== undefined && body.id !== id)
    return "The id in the request body must match the id in the path.";
  if (
    id === null &&
    !hasServerIds(collection) &&
    (typeof body.id !== "string" || !body.id)
  )
    return "The id property is required: it is the natural key of the item.";
  const missing = collection.required.filter(
    (key) => body[key] === undefined || body[key] === null,
  );
  if (missing.length)
    return `Missing required properties: ${missing.join(", ")}.`;
  const invalid = (collection.booleans ?? []).filter(
    (key) => typeof body[key] !== "boolean",
  );
  if (invalid.length)
    return `Properties must be booleans: ${invalid.join(", ")}.`;
  const violations = schemaViolations(
    COLLECTION_SCHEMAS[collection.name] ?? "",
    body,
  );
  if (violations.length) return violations.join(" ");
  return null;
}

export { ROLE_IDS } from "./fieldRules.ts";
export type { RoleId } from "./fieldRules.ts";

/**
 * "admin" is not a centre role: it stands for the platform administrators
 * (the /administrator whitelist), who manage centres and read the audit
 * trail and sign-ins of every centre.
 */
export type AccessRole = RoleId | "admin";

export const PLATFORM_ADMIN: AccessRole = "admin";

const ALL_ROLES: readonly RoleId[] = ROLE_IDS;
const FRONT_DESK: readonly RoleId[] = ["gestor", "secretaria"];
const TEACHING: readonly RoleId[] = ["gestor", "professor"];
const BILLING: readonly RoleId[] = ["gestor", "secretaria"];

export const ROLE_SCOPES: Record<
  string,
  { read: readonly AccessRole[]; write: readonly AccessRole[] }
> = {
  centres: { read: [...ALL_ROLES, "admin"], write: ["admin"] },
  roles: { read: [...ALL_ROLES, "admin"], write: [] },
  users: { read: [...ALL_ROLES, "admin"], write: ["gestor", "admin"] },
  "sign-ins": { read: ["admin"], write: [] },
  "user-invitations": { read: ALL_ROLES, write: ["gestor"] },
  "audit-events": { read: ["admin"], write: [] },
  courses: { read: ALL_ROLES, write: ["gestor"] },
  rooms: { read: ALL_ROLES, write: ["gestor"] },
  classes: { read: ALL_ROLES, write: FRONT_DESK },
  "class-cancellations": { read: ALL_ROLES, write: ["gestor"] },
  students: { read: ALL_ROLES, write: FRONT_DESK },
  "student-enrollments": { read: ALL_ROLES, write: FRONT_DESK },
  "student-documents": { read: ALL_ROLES, write: FRONT_DESK },
  "document-scans": { read: [], write: FRONT_DESK },
  "attendance-marks": { read: ALL_ROLES, write: TEACHING },
  "grade-entries": { read: ALL_ROLES, write: TEACHING },
  "exam-grades": { read: ALL_ROLES, write: TEACHING },
  "continuous-assessments": { read: ALL_ROLES, write: TEACHING },
  "paid-charges": { read: ALL_ROLES, write: BILLING },
  "charge-receipts": { read: ALL_ROLES, write: BILLING },
  "waived-charges": { read: ALL_ROLES, write: BILLING },
  "charge-discounts": { read: ALL_ROLES, write: BILLING },
  "payment-reversals": { read: ALL_ROLES, write: BILLING },
  "receipt-counters": { read: ALL_ROLES, write: BILLING },
  "centre-settings": { read: ALL_ROLES, write: ["gestor"] },
  // Direct delivery of receipts (email / WhatsApp). The provider
  // credentials are set by platform administrators (/admin/centres/{id}/
  // receipt-delivery); the Gestor principal only reads whether they exist.
  "receipt-deliveries": { read: [], write: BILLING },
  "messaging-credentials": { read: ["gestor"], write: [] },
  "tuition-charges": { read: ALL_ROLES, write: [] },
  "class-students": { read: ALL_ROLES, write: [] },
  dashboard: { read: ALL_ROLES, write: [] },
  reports: { read: BILLING, write: [] },
  expenses: { read: ALL_ROLES, write: BILLING },
  "recurring-expenses": { read: ALL_ROLES, write: BILLING },
};
