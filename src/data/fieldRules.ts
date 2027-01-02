export const ROLE_IDS = ["gestor", "secretaria", "professor"] as const;

export type RoleId = (typeof ROLE_IDS)[number];

export const CENTRE_PLANS = ["Sede", "Filial", "Parceiro"] as const;

export const EXPENSE_CATEGORY_IDS = [
  "ren",
  "sal",
  "com",
  "ene",
  "net",
  "sw",
  "did",
  "cons",
  "eq",
  "man",
  "mkt",
  "tra",
  "imp",
  "lim",
  "ban",
  "out",
] as const;

export const EXPENSE_PAYMENT_METHODS = [
  "Transferência",
  "Numerário",
  "M-Pesa",
  "e-Mola",
  "Cartão",
  "Cheque",
  "Débito directo",
] as const;

export const AUDIT_ACTIONS = [
  "create",
  "update",
  "delete",
  "cancel",
  "pay",
  "login",
  "export",
  "perm",
] as const;

export const PERMISSION_LEVELS = [
  "full",
  "read",
  "reg",
  "asg",
  "none",
] as const;

export type FieldRule =
  | {
      type: "string";
      minLength: number;
      maxLength: number;
      pattern?: string;
      enum?: readonly string[];
      format?: "date" | "date-time" | "email";
      nullable?: boolean;
    }
  | {
      type: "integer" | "number" | "money";
      minimum: number;
      maximum: number;
      nullable?: boolean;
    };

const text = (
  minLength: number,
  maxLength: number,
  extra: Partial<Extract<FieldRule, { type: "string" }>> = {},
): FieldRule => ({ type: "string", minLength, maxLength, ...extra });

const oneOf = (values: readonly string[], nullable?: boolean): FieldRule => ({
  type: "string",
  minLength: Math.min(...values.map((value) => value.length)),
  maxLength: Math.max(...values.map((value) => value.length)),
  enum: values,
  ...(nullable ? { nullable } : {}),
});

const integer = (minimum: number, maximum: number): FieldRule => ({
  type: "integer",
  minimum,
  maximum,
});

const amount = (minimum: number, maximum: number): FieldRule => ({
  type: "money",
  minimum,
  maximum,
});

const SLUG = "^[a-z0-9]+(-[a-z0-9]+)*$";
const DATE = "^\\d{4}-\\d{2}-\\d{2}$";
const LOCAL_DATE_TIME = "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}$";
const UTC_DATE_TIME = "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z$";
const OPTIONAL_EMAIL = "^$|^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$";

const id = text(1, 40);
const name = text(1, 120);
const label = text(0, 40);
const phone = text(0, 20);
const email = text(3, 120, { format: "email" });
const optionalEmail = text(0, 120, { pattern: OPTIONAL_EMAIL });
const date = text(10, 10, { format: "date", pattern: DATE });
const centreId = text(3, 40, { pattern: SLUG });
const reason = text(1, 200);

export const SCHEMA_RULES: Record<string, Record<string, FieldRule>> = {
  Money: {
    amount: { type: "number", minimum: -10_000_000, maximum: 10_000_000 },
    currency: text(3, 3, { pattern: "^[A-Z]{3}$" }),
  },
  Document: {
    id: text(0, 40),
    name: text(1, 255),
    size: text(0, 20),
  },
  Centre: {
    id: centreId,
    name: text(2, 80),
    initials: text(1, 4),
    city: text(2, 80),
    plan: oneOf(CENTRE_PLANS),
    address: text(0, 160),
    tax_id: text(0, 20),
    phone,
    email: optionalEmail,
    status: oneOf(["active", "archived"]),
    enrolment_fee: amount(0, 100_000),
    tuition_due_day: integer(1, 31),
    tuition_cutoff_day: integer(1, 31),
    tuition_penalty_percent: { type: "number", minimum: 0, maximum: 100 },
    tuition_penalty_after_days: integer(1, 365),
    student_count: integer(0, 100_000),
    class_count: integer(0, 10_000),
    user_count: integer(0, 10_000),
  },
  Course: {
    id,
    name: text(2, 80),
    price: amount(0, 1_000_000),
    price_unit_label: label,
    duration_label: text(0, 60),
    duration_months: integer(1, 60),
    levels_label: text(0, 160),
    icon: text(0, 40, { pattern: "^[a-z0-9_]*$" }),
    // Assessment plan (see data/assessment.ts).
    "assessment.types[].id": text(1, 40, { pattern: "^[\\w-]+$" }),
    "assessment.types[].name": text(2, 60),
    "assessment.types[].count": integer(1, 10),
    "assessment.examWeight": integer(0, 100),
  },
  Room: {
    id,
    name: text(2, 60),
    capacity: integer(1, 500),
  },
  Class: {
    id,
    name: text(1, 80),
    course_id: id,
    start_date: date,
    end_date: date,
    time_slot_label: text(0, 20),
    weekdays_label: label,
    teacher_name: text(0, 120),
    room: label,
    capacity: integer(1, 500),
    enrolled_count: integer(0, 500),
    start_label: text(0, 20),
    end_label: text(0, 20),
  },
  Student: {
    id,
    name: text(3, 120),
    code: text(0, 20),
    gender: oneOf(["M", "F"]),
    birth_date: { ...date, nullable: true } as FieldRule,
    phone,
    email: optionalEmail,
    address: text(0, 160),
    identity_document_number: text(0, 20),
    "class_ids[]": id,
    "enrolment_years[]": integer(2000, 2100),
    status: oneOf(["ok", "late", "drop"]),
  },
  Role: {
    id: oneOf(ROLE_IDS),
    name: text(1, 40),
    description: text(0, 160),
    colour_index: integer(0, 9),
    "permissions{}": oneOf(PERMISSION_LEVELS),
  },
  User: {
    id,
    name,
    email,
    phone,
    status: oneOf(["active", "invited", "suspended"]),
    "centre_roles{}": oneOf(ROLE_IDS),
    sign_in_method: oneOf(["google", "pass"]),
    last_login_at: text(20, 20, {
      format: "date-time",
      pattern: UTC_DATE_TIME,
    }),
    created_label: label,
    password_changed_label: label,
  },
  UserInvitation: {
    id,
    email,
    name: text(0, 120),
    role_id: oneOf(ROLE_IDS),
    centre_id: centreId,
    sent_at: text(20, 20, { format: "date-time", pattern: UTC_DATE_TIME }),
    emailed_at: text(20, 20, { format: "date-time", pattern: UTC_DATE_TIME }),
    invited_by_name: text(0, 120),
  },
  AuditEvent: {
    id,
    occurred_at: text(19, 19, { pattern: LOCAL_DATE_TIME }),
    user_name: name,
    action: oneOf(AUDIT_ACTIONS),
    module_label: text(1, 60),
    description: text(1, 500),
    centre_id: centreId,
    value_before: text(0, 500),
    value_after: text(0, 500),
    ip_address: text(0, 45),
    device_label: text(0, 60),
  },
  SignIn: {
    id,
    user_id: id,
    user_name: name,
    email,
    signed_in_at: text(20, 20, { format: "date-time", pattern: UTC_DATE_TIME }),
    token_fingerprint: text(64, 64, { pattern: "^[0-9a-f]{64}$" }),
    token_issued_at: text(20, 20, {
      format: "date-time",
      pattern: UTC_DATE_TIME,
    }),
    token_expires_at: text(20, 20, {
      format: "date-time",
      pattern: UTC_DATE_TIME,
    }),
  },
  Expense: {
    id,
    title: text(1, 120),
    category: oneOf(EXPENSE_CATEGORY_IDS),
    supplier: text(0, 120),
    amount: amount(0, 10_000_000),
    due_date: { ...date, nullable: true } as FieldRule,
    paid_date: { ...date, nullable: true } as FieldRule,
    payment_method: oneOf(["", ...EXPENSE_PAYMENT_METHODS]),
    reference: text(0, 60),
    recurring_expense_id: { ...id, nullable: true } as FieldRule,
    status: oneOf(["paid", "due", "expected", "cancel"]),
    reason: text(0, 200),
    note: text(0, 200),
    notes: text(0, 500),
  },
  RecurringExpense: {
    id,
    title: text(1, 120),
    category: oneOf(EXPENSE_CATEGORY_IDS),
    supplier: text(0, 120),
    amount: amount(0, 10_000_000),
    day_of_month: integer(1, 31),
    payment_method: oneOf(EXPENSE_PAYMENT_METHODS),
    start_month: integer(1, 12),
  },
  StudentEnrollments: {
    id,
    "enrollments[].class_id": id,
    "enrollments[].status": oneOf(["active", "dropped", "cancelled"]),
    "enrollments[].status_date_label": label,
    "enrollments[].reason": text(0, 200),
    "enrollments[].transferred_from_label": text(0, 120),
    "enrollments[].transfer_date_label": label,
    "enrollments[].transferred_from_class_id": id,
    "enrollments[].enrolled_on": date,
  },
  AttendanceMark: {
    id: text(2, 80),
    status: oneOf(["P", "F", "A", "J"]),
  },
  GradeEntry: {
    id: text(2, 80),
    "scores{}": { type: "number", minimum: 0, maximum: 20 },
    "certificate.no": text(6, 20, { pattern: "^\\d{4}/\\d+$" }),
    "certificate.date": date,
  },
  PaidCharge: { id: text(1, 60) },
  ChargeReceipt: {
    id: text(1, 60),
    reference: text(1, 60),
    payment_date_label: label,
    receipt_number: text(6, 20, { pattern: "^\\d{4}/\\d+$" }),
    registered_by_name: name,
    // Direct deliveries: recipients (comma separated) and when they were sent.
    email_sent_to: text(0, 254),
    email_sent_at: text(0, 30),
    whatsapp_sent_to: text(0, 120),
    whatsapp_sent_at: text(0, 30),
    fine_amount: amount(0, 10_000_000),
    charged_amount: amount(0, 10_000_000),
  },
  WaivedCharge: {
    id: text(1, 60),
    reason,
    note: text(0, 200),
    waived_at: text(20, 20, { format: "date-time", pattern: UTC_DATE_TIME }),
    waived_by_name: text(0, 120),
  },
  ChargeDiscount: {
    id: text(1, 60),
    discount_percent: {
      type: "number",
      minimum: 0,
      maximum: 100,
      nullable: true,
    },
    discount_amount: { type: "number", minimum: 0, maximum: 10_000_000 },
    reason: text(3, 200),
    granted_by_name: text(0, 120),
    granted_on_label: label,
  },
  PaymentReversal: { id: text(1, 60), reason },
  ExamGrade: {
    id: text(1, 80),
    grade: { type: "number", minimum: 0, maximum: 20 },
  },
  ContinuousAssessment: { id: text(1, 80) },
  StudentDocuments: {
    id,
    "documents[].id": text(0, 40),
    "documents[].name": text(1, 255),
    "documents[].size": text(0, 20),
  },
  ClassCancellation: { id },
  ReceiptCounter: {
    id: oneOf(["default"]),
    next_number: integer(1, 999_999),
  },
  CentreSettings: {
    id: oneOf(["default"]),
    receipt_email_from: text(0, 254),
    receipt_whatsapp_from: text(0, 20),
    receipt_recipient: oneOf(["guardian", "student", "both"]),
    receipt_issuer_name: text(0, 120),
    receipt_issuer_address: text(0, 160),
    receipt_issuer_city: text(0, 80),
    receipt_issuer_phone: phone,
    receipt_issuer_email: optionalEmail,
    receipt_issuer_tax_id: text(0, 20),
    receipt_footer: text(0, 240),
    // A small PNG or JPEG (resized when uploaded), as a data URL.
    receipt_logo: text(0, 300_000, {
      pattern: "^$|^data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+$",
    }),
    tuition_due_day: integer(1, 28),
    tuition_cutoff_day: integer(1, 31),
    fine_percent: { type: "number", minimum: 0, maximum: 100 },
    fine_after_days: integer(0, 365),
    enrolment_fee: amount(0, 100_000),
    // Course certificates (see data/certificate.ts).
    cert_layout: oneOf(["classico", "moderno", "minimalista"]),
    cert_title: text(0, 80),
    cert_text: text(0, 600),
    cert_accent: text(7, 7, { pattern: "^#[0-9A-Fa-f]{6}$" }),
    cert_signer1_name: text(0, 80),
    cert_signer1_role: text(0, 80),
    cert_signer2_name: text(0, 80),
    cert_signer2_role: text(0, 80),
    cert_footer: text(0, 240),
    cert_logo: text(0, 300_000, {
      pattern: "^$|^data:image/(png|jpeg);base64,[A-Za-z0-9+/=]+$",
    }),
  },
};

export const COLLECTION_SCHEMAS: Record<string, string> = {
  centres: "Centre",
  courses: "Course",
  rooms: "Room",
  classes: "Class",
  students: "Student",
  roles: "Role",
  users: "User",
  "user-invitations": "UserInvitation",
  "audit-events": "AuditEvent",
  "sign-ins": "SignIn",
  expenses: "Expense",
  "recurring-expenses": "RecurringExpense",
  "student-enrollments": "StudentEnrollments",
  "attendance-marks": "AttendanceMark",
  "grade-entries": "GradeEntry",
  "paid-charges": "PaidCharge",
  "charge-receipts": "ChargeReceipt",
  "waived-charges": "WaivedCharge",
  "charge-discounts": "ChargeDiscount",
  "payment-reversals": "PaymentReversal",
  "exam-grades": "ExamGrade",
  "continuous-assessments": "ContinuousAssessment",
  "student-documents": "StudentDocuments",
  "class-cancellations": "ClassCancellation",
  "receipt-counters": "ReceiptCounter",
  "centre-settings": "CentreSettings",
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function valuesAt(body: unknown, path: string): unknown[] {
  let current: unknown[] = [body];
  for (const segment of path.split(".")) {
    const key = segment.replace(/(\[\]|\{\})$/, "");
    const next: unknown[] = [];
    for (const value of current) {
      if (!isObject(value) || value[key] === undefined) continue;
      const found = value[key];
      if (segment.endsWith("[]")) {
        if (Array.isArray(found)) next.push(...found);
        else next.push(found);
      } else if (segment.endsWith("{}")) {
        if (isObject(found)) next.push(...Object.values(found));
        else next.push(found);
      } else next.push(found);
    }
    current = next;
  }
  return current;
}

const fieldName = (path: string) => path.replace(/\{\}/g, ".*");

export function ruleViolation(
  path: string,
  rule: FieldRule,
  value: unknown,
): string | null {
  const field = fieldName(path);
  if (value === null)
    return rule.nullable ? null : `${field} must not be null.`;
  if (rule.type === "string") {
    if (typeof value !== "string") return `${field} must be a string.`;
    const length = [...value].length;
    if (length < rule.minLength || length > rule.maxLength)
      return `${field} must have between ${rule.minLength} and ${rule.maxLength} characters.`;
    if (rule.enum && !rule.enum.includes(value))
      return `${field} must be one of: ${rule.enum.map((item) => JSON.stringify(item)).join(", ")}.`;
    if (rule.pattern && !new RegExp(rule.pattern, "u").test(value))
      return `${field} has an invalid format.`;
    return null;
  }
  const number =
    rule.type === "money" && isObject(value) ? value.amount : value;
  if (rule.type === "money" && !isObject(value))
    return `${field} must be a Money object.`;
  if (typeof number !== "number" || !Number.isFinite(number))
    return `${field} must be a number.`;
  if (rule.type === "integer" && !Number.isInteger(number))
    return `${field} must be an integer.`;
  if (number < rule.minimum || number > rule.maximum)
    return `${field} must be between ${rule.minimum} and ${rule.maximum}.`;
  return null;
}

export function schemaViolations(schema: string, body: unknown): string[] {
  const rules = SCHEMA_RULES[schema] ?? {};
  const errors: string[] = [];
  for (const [path, rule] of Object.entries(rules))
    for (const value of valuesAt(body, path)) {
      const error = ruleViolation(path, rule, value);
      if (error) {
        errors.push(error);
        break;
      }
    }
  if (isObject(body))
    for (const [key, value] of Object.entries(body))
      if (
        isObject(value) &&
        typeof value.amount === "number" &&
        typeof value.currency === "string"
      ) {
        const error = ruleViolation(
          key + ".currency",
          SCHEMA_RULES.Money.currency,
          value.currency,
        );
        if (error) errors.push(error);
      }
  return errors;
}
