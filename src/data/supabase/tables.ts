import type { WireItem } from "../resources.ts";

/**
 * How one REST collection is stored in Postgres.
 *
 * Every wire property listed in `columns` maps to a column of the same name.
 * Money properties (`{ amount, currency }`) map to `<key>_amount` and
 * `<key>_currency`. Anything else a client sends is kept in the `extra` jsonb
 * column, so wire items round-trip unchanged.
 */
export type TableSpec = {
  collection: string;
  table: string;
  scope: "organisation" | "centre";
  columns: readonly string[];
  money?: readonly string[];
  /** timestamptz columns, rendered on the wire as `YYYY-MM-DDTHH:MM:SSZ`. */
  instants?: readonly string[];
  /** Columns only the database writes: read like the others, never sent. */
  derived?: readonly string[];
  /** Columns whose null value is meaningful and kept on the wire. */
  nullable?: readonly string[];
  /** The database assigns ids (`<prefix><n>`) when the client sends none. */
  serverIds?: boolean;
  /** `centre_id` is part of the wire item, not only the storage key. */
  centreField?: boolean;
  /** Lists are returned newest first. */
  newestFirst?: boolean;
};

export const TABLES: readonly TableSpec[] = [
  {
    collection: "centres",
    table: "centres",
    scope: "organisation",
    columns: [
      "name",
      "initials",
      "city",
      "plan",
      "address",
      "tax_id",
      "phone",
      "email",
      "status",
      "student_count",
      "class_count",
      "user_count",
      "tuition_due_day",
      "tuition_cutoff_day",
      "tuition_penalty_percent",
      "tuition_penalty_after_days",
      "enrolment_fee_due_at_enrollment",
    ],
    money: ["enrolment_fee"],
  },
  {
    collection: "roles",
    table: "roles",
    scope: "organisation",
    columns: ["name", "description", "built_in", "colour_index", "permissions"],
  },
  {
    collection: "users",
    table: "users",
    scope: "organisation",
    serverIds: true,
    columns: [
      "name",
      "email",
      "phone",
      "status",
      "centre_roles",
      "sign_in_method",
      "mfa_enabled",
      "created_label",
      "password_changed_label",
      "picture",
    ],
    derived: ["last_login_at"],
    instants: ["last_login_at"],
  },
  {
    collection: "sign-ins",
    table: "sign_ins",
    scope: "organisation",
    serverIds: true,
    newestFirst: true,
    columns: [
      "user_id",
      "user_name",
      "email",
      "signed_in_at",
      "token_fingerprint",
      "token_issued_at",
      "token_expires_at",
    ],
    instants: ["signed_in_at", "token_issued_at", "token_expires_at"],
  },
  {
    collection: "courses",
    table: "courses",
    scope: "centre",
    serverIds: true,
    columns: [
      "name",
      "price_unit_label",
      "duration_label",
      "duration_months",
      "levels_label",
      "icon",
    ],
    money: ["price"],
  },
  {
    collection: "rooms",
    table: "rooms",
    scope: "centre",
    serverIds: true,
    columns: ["name", "capacity"],
  },
  {
    collection: "classes",
    table: "classes",
    scope: "centre",
    serverIds: true,
    columns: [
      "name",
      "course_id",
      "archived",
      "start_date",
      "end_date",
      "time_slot_label",
      "weekdays_label",
      "teacher_name",
      "teacher_id",
      "room",
      "capacity",
      "enrolled_count",
      "start_label",
      "end_label",
    ],
  },
  {
    collection: "students",
    table: "students",
    scope: "centre",
    serverIds: true,
    columns: [
      "name",
      "code",
      "gender",
      "birth_date",
      "phone",
      "email",
      "address",
      "identity_document_number",
      "class_ids",
      "status",
    ],
    nullable: ["birth_date"],
  },
  {
    collection: "user-invitations",
    table: "user_invitations",
    scope: "centre",
    serverIds: true,
    centreField: true,
    newestFirst: true,
    columns: ["email", "name", "role_id", "sent_at", "invited_by_name"],
    derived: ["emailed_at"],
    instants: ["sent_at", "emailed_at"],
  },
  {
    collection: "audit-events",
    table: "audit_events",
    scope: "centre",
    serverIds: true,
    centreField: true,
    newestFirst: true,
    columns: [
      "occurred_at",
      "user_name",
      "action",
      "module_label",
      "description",
      "value_before",
      "value_after",
      "ip_address",
      "device_label",
    ],
  },
  {
    collection: "expenses",
    table: "expenses",
    scope: "centre",
    serverIds: true,
    columns: [
      "title",
      "category",
      "supplier",
      "due_date",
      "paid_date",
      "payment_method",
      "reference",
      "recurring_expense_id",
      "status",
      "reason",
      "note",
      "notes",
      "documents",
    ],
    money: ["amount"],
    nullable: ["due_date", "paid_date", "recurring_expense_id"],
  },
  {
    collection: "recurring-expenses",
    table: "recurring_expenses",
    scope: "centre",
    serverIds: true,
    columns: [
      "title",
      "category",
      "supplier",
      "day_of_month",
      "payment_method",
      "variable_amount",
      "start_month",
      "active",
    ],
    money: ["amount"],
  },
  op("student-enrollments", "student_enrollments", "enrollments"),
  op("attendance-marks", "attendance_marks", "status"),
  op("grade-entries", "grade_entries", "scores"),
  op("paid-charges", "paid_charges", "paid"),
  {
    collection: "charge-receipts",
    table: "charge_receipts",
    scope: "centre",
    columns: [
      "reference",
      "payment_date_label",
      "receipt_number",
      "registered_by_name",
      "email_sent_to",
      "email_sent_at",
      "whatsapp_sent_to",
      "whatsapp_sent_at",
    ],
  },
  {
    collection: "waived-charges",
    table: "waived_charges",
    scope: "centre",
    columns: ["reason", "note", "waived_at", "waived_by_name"],
    instants: ["waived_at"],
  },
  {
    collection: "charge-discounts",
    table: "charge_discounts",
    scope: "centre",
    columns: [
      "discount_percent",
      "discount_amount",
      "reason",
      "granted_by_name",
      "granted_on_label",
    ],
    nullable: ["discount_percent"],
  },
  op("payment-reversals", "payment_reversals", "reason"),
  op("exam-grades", "exam_grades", "grade"),
  op("continuous-assessments", "continuous_assessments", "scores"),
  op("student-documents", "student_documents", "documents"),
  op("class-cancellations", "class_cancellations", "cancelled"),
  op("receipt-counters", "receipt_counters", "next_number"),
  {
    collection: "centre-settings",
    table: "centre_settings",
    scope: "centre",
    columns: [
      "document_capture",
      "receipt_email_enabled",
      "receipt_email_from",
      "receipt_whatsapp_enabled",
      "receipt_whatsapp_from",
      "receipt_recipient",
      "tuition_due_day",
      "tuition_cutoff_day",
      "tuition_skip_before_enrolment",
      "tuition_skip_late_start_month",
      "tuition_skip_early_end_month",
      "fines_enabled",
      "fine_percent",
      "fine_after_days",
    ],
    money: ["enrolment_fee"],
  },
];

function op(collection: string, table: string, field: string): TableSpec {
  return { collection, table, scope: "centre", columns: [field] };
}

export const ID_PREFIXES: Record<string, string> = {
  courses: "c",
  rooms: "room",
  classes: "t",
  students: "s",
  users: "u",
  "user-invitations": "i",
  "audit-events": "a",
  "sign-ins": "l",
  expenses: "x",
  "recurring-expenses": "r",
};

export function findTable(collection: string): TableSpec | undefined {
  return TABLES.find((spec) => spec.collection === collection);
}

const STORAGE_KEYS = new Set(["id", "centre_id"]);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Every column the client writes, in a stable order (used by the seed too). */
export function writableColumns(spec: TableSpec): string[] {
  return [
    "id",
    ...(spec.scope === "centre" ? ["centre_id"] : []),
    ...spec.columns,
    ...(spec.money ?? []).flatMap((key) => [
      `${key}_amount`,
      `${key}_currency`,
    ]),
    "extra",
  ];
}

/**
 * Converts a wire item into a full row. Properties the item does not carry
 * become null, so an update replaces the whole item like the REST PUT did.
 */
export function toRow(
  spec: TableSpec,
  item: Record<string, unknown>,
  centre: string | null,
): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (typeof item.id === "string") row.id = item.id;
  if (spec.scope === "centre") row.centre_id = centre;
  const known = new Set<string>([
    ...STORAGE_KEYS,
    ...spec.columns,
    ...(spec.derived ?? []),
  ]);
  for (const column of spec.columns) row[column] = item[column] ?? null;
  for (const key of spec.money ?? []) {
    known.add(key);
    const value = item[key];
    row[`${key}_amount`] =
      isObject(value) && typeof value.amount === "number" ? value.amount : null;
    row[`${key}_currency`] =
      isObject(value) && typeof value.currency === "string"
        ? value.currency
        : null;
  }
  row.extra = Object.fromEntries(
    Object.entries(item).filter(
      ([key, value]) => !known.has(key) && value !== undefined,
    ),
  );
  return row;
}

const instant = (value: unknown) => {
  if (typeof value !== "string") return value;
  const time = Date.parse(value);
  return Number.isNaN(time)
    ? value
    : new Date(time).toISOString().replace(/\.\d{3}Z$/, "Z");
};

/** Converts a database row back into the wire item the REST API returned. */
export function fromRow(
  spec: TableSpec,
  row: Record<string, unknown>,
): WireItem {
  const item: Record<string, unknown> = { id: row.id };
  if (spec.centreField) item.centre_id = row.centre_id;
  const nullable = new Set(spec.nullable ?? []);
  const instants = new Set(spec.instants ?? []);
  for (const column of [...spec.columns, ...(spec.derived ?? [])]) {
    const value = row[column];
    if (value === null || value === undefined) {
      if (nullable.has(column)) item[column] = null;
      continue;
    }
    item[column] = instants.has(column) ? instant(value) : value;
  }
  for (const key of spec.money ?? []) {
    const amount = row[`${key}_amount`];
    if (amount === null || amount === undefined) continue;
    item[key] = {
      amount: Number(amount),
      currency: row[`${key}_currency`] ?? "MZN",
    };
  }
  if (isObject(row.extra))
    for (const [key, value] of Object.entries(row.extra))
      if (!(key in item)) item[key] = value;
  return item as WireItem;
}
