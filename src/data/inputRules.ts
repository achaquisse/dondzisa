import { SCHEMA_RULES } from "./fieldRules.ts";
import type { FieldRule } from "./fieldRules.ts";

type TextRule = Extract<FieldRule, { type: "string" }>;
type NumberRule = Exclude<FieldRule, { type: "string" }>;

export const MAX_SEARCH_LENGTH = 100;

function textRule(schema: string, field: string): TextRule {
  const rule = SCHEMA_RULES[schema]?.[field];
  if (!rule || rule.type !== "string")
    throw new Error(`No text rule for ${schema}.${field}`);
  return rule;
}

function numberRule(schema: string, field: string): NumberRule {
  const rule = SCHEMA_RULES[schema]?.[field];
  if (!rule || rule.type === "string")
    throw new Error(`No numeric rule for ${schema}.${field}`);
  return rule;
}

const DOCUMENT_TYPE_ROOM = 40;
const NAME_PART = Math.floor((textRule("Student", "name").maxLength - 1) / 2);

export const INPUT_RULES = {
  centreName: textRule("Centre", "name"),
  centreCity: textRule("Centre", "city"),
  centreId: textRule("Centre", "id"),
  centreAddress: textRule("Centre", "address"),
  centreTaxId: textRule("Centre", "tax_id"),
  centrePhone: textRule("Centre", "phone"),
  centreEmail: textRule("Centre", "email"),
  enrolmentFee: numberRule("CentreSettings", "enrolment_fee"),
  courseName: textRule("Course", "name"),
  courseLevels: textRule("Course", "levels_label"),
  courseDuration: textRule("Course", "duration_label"),
  coursePrice: numberRule("Course", "price"),
  courseMonths: numberRule("Course", "duration_months"),
  issuerName: textRule("CentreSettings", "receipt_issuer_name"),
  issuerAddress: textRule("CentreSettings", "receipt_issuer_address"),
  issuerCity: textRule("CentreSettings", "receipt_issuer_city"),
  issuerFooter: textRule("CentreSettings", "receipt_footer"),
  tuitionDueDay: numberRule("CentreSettings", "tuition_due_day"),
  tuitionCutoffDay: numberRule("CentreSettings", "tuition_cutoff_day"),
  finePercent: numberRule("CentreSettings", "fine_percent"),
  fineAfterDays: numberRule("CentreSettings", "fine_after_days"),
  roomName: textRule("Room", "name"),
  roomCapacity: numberRule("Room", "capacity"),
  className: textRule("Class", "name"),
  classCapacity: numberRule("Class", "capacity"),
  studentName: textRule("Student", "name"),
  studentNamePart: {
    ...textRule("Student", "name"),
    minLength: 1,
    maxLength: NAME_PART,
  },
  studentPhone: textRule("Student", "phone"),
  studentEmail: textRule("Student", "email"),
  studentAddress: textRule("Student", "address"),
  identityDocument: textRule("Student", "identity_document_number"),
  userName: textRule("User", "name"),
  userEmail: textRule("User", "email"),
  userPhone: textRule("User", "phone"),
  invitationName: textRule("UserInvitation", "name"),
  documentDescription: {
    ...textRule("Document", "name"),
    minLength: 0,
    maxLength: textRule("Document", "name").maxLength - DOCUMENT_TYPE_ROOM,
  },
  reason: textRule("WaivedCharge", "reason"),
  paymentReference: { ...textRule("ChargeReceipt", "reference"), minLength: 0 },
  expenseTitle: textRule("Expense", "title"),
  expenseSupplier: textRule("Expense", "supplier"),
  expenseAmount: numberRule("Expense", "amount"),
  expenseReference: textRule("Expense", "reference"),
  expenseNote: textRule("Expense", "note"),
  expenseNotes: textRule("Expense", "notes"),
  dayOfMonth: {
    ...numberRule("RecurringExpense", "day_of_month"),
    maximum: 28,
  },
  examGrade: numberRule("ExamGrade", "grade"),
  weight: { type: "integer", minimum: 0, maximum: 100 } as NumberRule,
  search: { type: "string", minLength: 0, maxLength: MAX_SEARCH_LENGTH },
} satisfies Record<string, FieldRule>;

export type InputRuleName = keyof typeof INPUT_RULES;

const numericLength = (rule: NumberRule) =>
  Math.max(String(rule.minimum).length, String(rule.maximum).length) +
  (rule.type === "integer" ? 0 : 3);

export const LIMITS = Object.fromEntries(
  Object.entries(INPUT_RULES).map(([key, rule]) => [
    key,
    rule.type === "string" ? rule.maxLength : numericLength(rule),
  ]),
) as Record<InputRuleName, number>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u;
const PHONE = /^\+?[0-9][0-9 ()-]*$/u;
const TAX_ID = /^\d{9}$/u;

const chars = (value: string) => [...value].length;

export function textError(
  label: string,
  value: unknown,
  rule: TextRule,
  required = rule.minLength > 0,
): string {
  const text = String(value ?? "").trim();
  if (!text) return required ? `${label}: campo obrigatório` : "";
  const length = chars(text);
  if (length < rule.minLength)
    return `${label}: mínimo de ${rule.minLength} caracteres`;
  if (length > rule.maxLength)
    return `${label}: máximo de ${rule.maxLength} caracteres`;
  if (rule.enum && !rule.enum.includes(text)) return `${label}: valor inválido`;
  if (
    (rule.format === "email" || (rule.pattern && rule.pattern.includes("@"))) &&
    !EMAIL.test(text)
  )
    return `${label}: email inválido`;
  if (rule.pattern && !new RegExp(rule.pattern, "u").test(text))
    return `${label}: formato inválido`;
  return "";
}

export function parseNumber(value: unknown): number {
  const text = String(value ?? "")
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");
  return text === "" ? Number.NaN : Number(text);
}

export function numberError(
  label: string,
  value: unknown,
  rule: NumberRule,
  required = true,
): string {
  if (String(value ?? "").trim() === "")
    return required ? `${label}: campo obrigatório` : "";
  const number = parseNumber(value);
  if (!Number.isFinite(number)) return `${label}: indique um número`;
  if (rule.type === "integer" && !Number.isInteger(number))
    return `${label}: indique um número inteiro`;
  if (number < rule.minimum || number > rule.maximum)
    return `${label}: entre ${rule.minimum} e ${rule.maximum}`;
  return "";
}

export function phoneError(label: string, value: unknown, rule: TextRule) {
  const text = String(value ?? "").trim();
  const base = textError(label, text, rule);
  if (base || !text) return base;
  const digits = text.replace(/\D/g, "").length;
  return PHONE.test(text) && digits >= 7 && digits <= 15
    ? ""
    : `${label}: telefone inválido`;
}

export function taxIdError(label: string, value: unknown, rule: TextRule) {
  const text = String(value ?? "").trim();
  const base = textError(label, text, rule);
  if (base || !text) return base;
  return TAX_ID.test(text) ? "" : `${label}: deve ter 9 dígitos`;
}

export function dateError(
  label: string,
  value: unknown,
  { required = false, min = "", max = "" } = {},
): string {
  const text = String(value ?? "").trim();
  if (!text) return required ? `${label}: campo obrigatório` : "";
  if (
    !/^\d{4}-\d{2}-\d{2}$/u.test(text) ||
    Number.isNaN(Date.parse(text + "T00:00:00Z")) ||
    new Date(text + "T00:00:00Z").toISOString().slice(0, 10) !== text
  )
    return `${label}: data inválida`;
  if (min && text < min) return `${label}: não pode ser anterior a ${min}`;
  if (max && text > max) return `${label}: não pode ser posterior a ${max}`;
  return "";
}

export function displayDateError(label: string, value: unknown, max = "") {
  const text = String(value ?? "").trim();
  if (!text) return "";
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/u.exec(text);
  if (!match) return `${label}: use o formato dd/mm/aaaa`;
  return dateError(label, `${match[3]}-${match[2]}-${match[1]}`, { max });
}

/**
 * Age in whole years on `todayIso` of someone born on `birthIso` (both
 * yyyy-mm-dd); null when the birth date is missing, invalid or in the future.
 */
export function ageOn(birthIso: unknown, todayIso: string): number | null {
  const birth = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthIso ?? ""));
  const today = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayIso);
  if (!birth || !today) return null;
  const [, by, bm, bd] = birth.map(Number);
  const [, ty, tm, td] = today.map(Number);
  const age = ty - by - (tm < bm || (tm === bm && td < bd) ? 1 : 0);
  return age >= 0 ? age : null;
}

/** "14/02/2010" → "2010-02-14"; other values are returned unchanged. */
export function dmyToIso(value: unknown): string {
  const text = String(value ?? "").trim();
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : text;
}

/** Students under this age need a guardian (encarregado de educação). */
export const ADULT_AGE = 18;

/** Today as yyyy-mm-dd in local time. */
export function localTodayIso(now: Date = new Date()): string {
  return (
    now.getFullYear() +
    "-" +
    String(now.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(now.getDate()).padStart(2, "0")
  );
}

type StudentForm = Record<string, string | undefined>;

export function studentFormError(form: StudentForm, today = ""): string {
  const name = `${(form.first ?? "").trim()} ${(form.last ?? "").trim()}`;
  return firstError(
    textError("Nomes", form.first, INPUT_RULES.studentNamePart, true),
    textError("Apelido", form.last, INPUT_RULES.studentNamePart, true),
    textError("Nome completo", name, INPUT_RULES.studentName),
    dateError("Data de nascimento", form.birth, { max: today }),
    textError("Nº do BI", form.bi, INPUT_RULES.identityDocument),
    dateError("Validade do BI", form.biValid),
    phoneError("Telefone", form.phone, INPUT_RULES.studentPhone),
    textError("Email", form.email, INPUT_RULES.studentEmail),
    textError("Morada", form.address, INPUT_RULES.studentAddress),
    textError("Nome do encarregado", form.gName, {
      ...INPUT_RULES.userName,
      minLength: 0,
    }),
    phoneError(
      "Telefone do encarregado",
      form.gPhone,
      INPUT_RULES.studentPhone,
    ),
    guardianError(form),
  );
}

/** A minor (by date of birth) must have a guardian's name and phone. */
export function guardianError(form: StudentForm): string {
  const age = ageOn(form.birth, localTodayIso());
  if (age === null || age >= ADULT_AGE) return "";
  if (!(form.gName ?? "").trim())
    return "Indique o nome do encarregado de educação (estudante menor de idade)";
  if (!(form.gPhone ?? "").trim())
    return "Indique o telefone do encarregado de educação (estudante menor de idade)";
  return "";
}

export function studentInfoError(info: StudentForm, today = ""): string {
  return firstError(
    textError("Nome completo", info.name, INPUT_RULES.studentName, true),
    displayDateError("Data de nascimento", info.birth, today),
    textError("Nº do BI", info.bi, INPUT_RULES.identityDocument),
    phoneError("Telefone", info.phone, INPUT_RULES.studentPhone),
    textError("Email", info.email, INPUT_RULES.studentEmail),
    textError("Endereço", info.addr, INPUT_RULES.studentAddress),
    textError("Encarregado de educação", info.gName, {
      ...INPUT_RULES.userName,
      minLength: 0,
    }),
    phoneError(
      "Telefone do encarregado",
      info.gPhone,
      INPUT_RULES.studentPhone,
    ),
    // The profile keeps the date of birth as dd/mm/yyyy.
    guardianError({ ...info, birth: dmyToIso(info.birth) }),
  );
}

export function sanitizeGrade(value: unknown): string {
  const rule = INPUT_RULES.examGrade;
  const text = String(value ?? "")
    .replace(/[^0-9.,]/gu, "")
    .replace(/([.,].*)[.,]/gu, "$1")
    .slice(0, LIMITS.examGrade);
  const number = parseNumber(text);
  if (Number.isFinite(number) && number > rule.maximum)
    return String(rule.maximum);
  return text;
}

export const firstError = (...errors: string[]) =>
  errors.find((error) => error) ?? "";
