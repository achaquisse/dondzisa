import { comparePt } from "./intl.ts";
import { todayIso } from "./today.ts";
import { appliedDiscount } from "./discounts.ts";
import type { StoredDiscount } from "./discounts.ts";
import { CURRENCY } from "./resources.ts";
import {
  BASE_ENROLMENT_YEAR,
  enrolmentFeeCharges,
  isEnrolmentFeeKey,
  studentEnrolmentYears,
} from "./enrolmentYears.ts";
import {
  fineFor,
  fineFrom,
  isoLabel,
  tuitionKey,
  tuitionMonths,
  tuitionRules,
} from "./tuition.ts";
import type { ManagementData, WireData, WireItem } from "./resources.ts";
import { STATUS_RANK, gradeResult, planOf, readScores } from "./assessment.ts";

export function hashCode(value: string) {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
  return hash;
}

type Operations = Record<string, any>;

export type Enrollment = {
  id: string;
  st: string;
  date?: string;
  reason?: string;
  [key: string]: unknown;
};

export function enrollmentsOf(student: any, ops: Operations): Enrollment[] {
  const stored = ops.enr?.[student.id];
  if (stored) return stored;
  const dropped = student.status === "drop";
  return student.turmas.map((id: string, index: number) => ({
    id,
    st: dropped && index === 0 ? "dropped" : "active",
    date: dropped ? "07 Jul 2026" : "",
    reason: dropped ? "Mudança de residência" : "",
  }));
}

export type RosterState = "active" | "dropped" | "transferred";

/**
 * The students of a class from their enrolments: those enrolled now and,
 * with `history`, also those who dropped out or were transferred out (the
 * record of a finished class). Annulled enrolments are left out.
 */
export function classRoster(
  classId: string,
  students: readonly any[],
  ops: Operations,
  history = false,
): { student: any; state: RosterState }[] {
  const roster: { student: any; state: RosterState }[] = [];
  for (const student of students) {
    const entries = enrollmentsOf(student, ops);
    const own = entries.find((entry) => entry.id === classId);
    if (own?.st === "active") roster.push({ student, state: "active" });
    else if (!history) continue;
    else if (own?.st === "dropped") roster.push({ student, state: "dropped" });
    else if (entries.some((entry) => entry.fromId === classId))
      roster.push({ student, state: "transferred" });
  }
  return roster;
}

/**
 * "drop" when the student has no active enrolment in a current class. When
 * `records` is given, enrolments in archived classes (finished courses) no
 * longer count as active.
 */
export function studentStatus(
  student: any,
  ops: Operations,
  records?: { turmas: any[] },
) {
  const current = records && new Set(records.turmas.map((item) => item.id));
  if (
    enrollmentsOf(student, ops).every(
      (entry) => entry.st !== "active" || (current && !current.has(entry.id)),
    )
  )
    return "drop";
  return student.status === "drop" ? "ok" : student.status;
}

/**
 * Whether the student was never (validly) enrolled in a class: no enrolment,
 * or only enrolments annulled as mistakes.
 */
export const neverEnrolled = (student: any, ops: Operations) =>
  enrollmentsOf(student, ops).every((entry) => entry.st === "cancelled");

/**
 * Status shown on the student list: like `studentStatus`, but a student whose
 * only remaining enrolments are in finished (archived, not cancelled) classes
 * is "done" — they completed the course — instead of "drop", and a student
 * never enrolled in a class is "none" (não matriculado), not a dropout.
 */
export function studentListStatus(
  student: any,
  ops: Operations,
  records: { turmas: any[]; pastTurmas?: any[] },
) {
  const status = studentStatus(student, ops, records);
  if (status !== "drop") return status;
  if (neverEnrolled(student, ops)) return "none";
  const finished = new Set(
    (records.pastTurmas ?? [])
      .filter((cls) => !ops.cancelledT?.[cls.id])
      .map((cls) => cls.id),
  );
  return enrollmentsOf(student, ops).some(
    (entry) => entry.st === "active" && finished.has(entry.id),
  )
    ? "done"
    : "drop";
}

/** True when the class period [sd, ed] overlaps the ISO range [from, to]. */
export const classInPeriod = (cls: any, from: string, to: string) =>
  !!cls && (!from || (cls.ed || cls.sd) >= from) && (!to || cls.sd <= to);

/**
 * The years a student is enrolled for, oldest first. Students recorded before
 * enrolments were annual carry none: their code tells the year they joined.
 */
export const enrolledYears = (student: any): string[] =>
  Array.isArray(student.years)
    ? studentEnrolmentYears(student).map(String)
    : [+String(student.code).slice(3) >= 1300 ? "2026" : "2025"];

/** The year a student joined the centre; "" without any enrolment. */
export const enrollmentYear = (student: any) => enrolledYears(student)[0] ?? "";

export const MONTH_INDEX: Record<string, number> = {
  Jan: 1,
  Fev: 2,
  Mar: 3,
  Abr: 4,
  Mai: 5,
  Jun: 6,
  Jul: 7,
  Ago: 8,
  Set: 9,
  Out: 10,
  Nov: 11,
  Dez: 12,
};

export const MONTH_NAMES = Object.keys(MONTH_INDEX);

/** ISO date of "05 Out 2026"; labels without a year belong to the base year. */
export function isoFromLabel(
  label: unknown,
  year: number = BASE_ENROLMENT_YEAR,
): string | null {
  const match = /^(\d{1,2}) ([A-Z][a-z]{2})(?: (\d{4}))?$/.exec(
    String(label ?? "").trim(),
  );
  const month = match && MONTH_INDEX[match[2]];
  if (!match || !month) return null;
  return `${match[3] ?? year}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`;
}

export type ChargeReceipt = {
  ref: string;
  date: string;
  no: string;
  by: string;
  /** Recipients the receipt was sent to directly, and when. */
  emailTo?: string;
  emailAt?: string;
  waTo?: string;
  waAt?: string;
};

// The demonstration's older payments have no receipt of their own, so it makes
// them up (see mockServer.ts). Never done with the data of a real centre.
let demoReceipts = false;

export const inventDemoReceipts = () => {
  demoReceipts = true;
};

/**
 * The receipt of a paid charge. A payment recorded without one is counted in
 * the month it was due, with no number, reference or author.
 */
export function chargeReceipt(
  chargeKey: string,
  dueLabel: string,
  ops: Operations,
): ChargeReceipt {
  const stored = ops.payInfo?.[chargeKey];
  if (stored) return stored;
  if (!demoReceipts)
    return {
      ref: "—",
      date: /\d{4}$/.test(dueLabel)
        ? dueLabel
        : dueLabel + " " + BASE_ENROLMENT_YEAR,
      no: "—",
      by: "—",
    };
  const hash = hashCode(chargeKey);
  const month = MONTH_INDEX[dueLabel.slice(3, 6)] ?? 1;
  const day = String(1 + (hash % 5)).padStart(2, "0");
  const year = /\d{4}$/.exec(dueLabel)?.[0] ?? BASE_ENROLMENT_YEAR;
  return {
    ref:
      hash % 3 === 1
        ? "—"
        : "9K" +
          ((hash * 7919) % 99999999)
            .toString(36)
            .toUpperCase()
            .padStart(6, "X"),
    date: day + " " + MONTH_NAMES[month - 1] + " " + year,
    no: year + "/" + (1000 + (hash % 900)),
    by: hash % 3 ? "Yolanda Mabunda" : "Argélio Pascoal",
  };
}

export type Charge = {
  k: string;
  item: string;
  /** Amount due: tuition after any discount, plus any fine. */
  amt: number;
  /** Due label, e.g. "05 Out 2026". */
  due: string;
  st: string;
  turma: string;
  /** Due date (ISO). */
  dueIso?: string;
  /** "YYYY-MM" of a tuition charge. */
  period?: string;
  classId?: string;
  courseId?: string;
  /** Amount before discount. */
  gross?: number;
  /** Discount applied (MZN); 0 when none. */
  disc?: number;
  discount?: StoredDiscount | null;
  /** Fine (multa) owed or paid on a late tuition; 0 when none. */
  fine?: number;
  /** Date (ISO) from which a fine applies to this tuition, when fines are on. */
  fineFrom?: string;
};

// Tuition months of the base year as keyed before tuition followed the class
// period (`<student>-0` … `<student>-3` for Julho … Outubro 2026). Payments
// recorded under those keys keep counting for the same month.
const LEGACY_PERIODS = ["2026-07", "2026-08", "2026-09", "2026-10"];

const CHARGE_RECORDS = ["paid", "cancelled", "disc", "payInfo", "unpaid"];

const hasRecord = (ops: Operations, key: string) =>
  CHARGE_RECORDS.some((name) => ops[name]?.[key] !== undefined);

const classLabel = (cls: any) =>
  cls.name + (cls.time ? " · " + String(cls.time).slice(0, 5) : "");

/**
 * The charges of a student: one enrolment fee per enrolled year and the
 * monthly tuition of every class enrolment (see tuition.ts), settled by the
 * payments, waivers and discounts recorded in `ops`. `today` (ISO) decides
 * what is late and which fines apply.
 */
export function studentCharges(
  student: any,
  records: { turmas: any[]; courses: any[]; pastTurmas?: any[] },
  ops: Operations,
  enrolmentFee = 0,
  today: string = todayIso(),
): Charge[] {
  const rules = tuitionRules(ops.cs);
  const live = new Map(records.turmas.map((cls) => [cls.id, cls]));
  const past = new Map((records.pastTurmas ?? []).map((cls) => [cls.id, cls]));
  const classOf = (id: string) => live.get(id) ?? past.get(id);
  const enrollments = enrollmentsOf(student, ops);
  // One enrolment fee per enrolled year. Former students (no class, or only
  // archived ones) have no fee for the base year unless they were enrolled
  // for it explicitly.
  const list: Charge[] = enrolmentFeeCharges(
    student,
    enrolmentFee,
    enrollments.some((entry) => live.has(entry.id)),
  ).map((fee) => ({ ...fee, dueIso: isoFromLabel(fee.due) ?? undefined }));
  const fees = list.length;
  const keys = new Set<string>();
  enrollments.forEach((entry, index) => {
    const cls = classOf(entry.id);
    if (!cls) return;
    const archived = !live.has(cls.id);
    const from =
      typeof entry.fromId === "string" ? classOf(entry.fromId) : null;
    const transferIso = from ? isoFromLabel(entry.tdate) : null;
    const transferPeriod = transferIso ? transferIso.slice(0, 7) : null;
    const since = typeof entry.since === "string" ? entry.since : null;
    // A transferred enrolment is charged in the former class until the month
    // of the transfer, and in the new class from then on.
    const segments: { cls: any; months: ReturnType<typeof tuitionMonths> }[] =
      from && transferPeriod
        ? [
            {
              cls: from,
              months: tuitionMonths(from, since, rules).filter(
                (month) => month.period < transferPeriod,
              ),
            },
            {
              cls,
              months: tuitionMonths(cls, since, rules).filter(
                (month) => month.period >= transferPeriod,
              ),
            },
          ]
        : [{ cls, months: tuitionMonths(cls, since, rules) }];
    for (const segment of segments) {
      const price =
        records.courses.find((item) => item.id === segment.cls.course)?.price ??
        0;
      for (const month of segment.months) {
        let k = tuitionKey(student.id, segment.cls.id, month.period);
        const legacy = LEGACY_PERIODS.indexOf(month.period);
        if (
          index === 0 &&
          legacy >= 0 &&
          hasRecord(ops, student.id + "-" + legacy)
        )
          k = student.id + "-" + legacy;
        // A month already paid in the former class is not charged again.
        if (from && segment.cls === cls) {
          const before = tuitionKey(student.id, from.id, month.period);
          if (hasRecord(ops, before)) k = before;
        }
        if (keys.has(k)) continue;
        // Finished classes keep only the charges something was recorded on.
        if (archived && !hasRecord(ops, k)) continue;
        keys.add(k);
        list.push({
          k,
          item: month.label,
          amt: price,
          due: isoLabel(month.due),
          dueIso: month.due,
          period: month.period,
          st: month.due < today ? "late" : "pending",
          turma: classLabel(segment.cls),
          classId: segment.cls.id,
          courseId: segment.cls.course,
        });
      }
    }
  });
  const enrolmentOf = (charge: Charge) =>
    enrollments.find(
      (entry) => entry.id === charge.classId || entry.fromId === charge.classId,
    );
  return list.map((charge, position) => {
    const isFee = position < fees;
    let st = ops.paid?.[charge.k]
      ? "paid"
      : ops.cancelled?.[charge.k]
        ? "cancel"
        : ops.unpaid?.[charge.k] && isFee
          ? "pending"
          : charge.st;
    if (!isFee && st !== "paid" && st !== "cancel") {
      const entry = enrolmentOf(charge);
      const dropped = entry?.st === "dropped" ? isoFromLabel(entry.date) : null;
      if (
        entry?.st === "cancelled" ||
        (charge.classId && ops.cancelledT?.[charge.classId]) ||
        (entry?.st === "dropped" &&
          (dropped ? (charge.dueIso ?? "") > dropped : st === "pending"))
      )
        st = "cancel";
    }
    // A paid tuition keeps the price it was paid at, even if the course
    // price changes later.
    const paidGross = Number(ops.payInfo?.[charge.k]?.gross);
    const gross =
      !isFee && st === "paid" && Number.isFinite(paidGross) && paidGross >= 0
        ? paidGross
        : charge.amt;
    const discount = ops.disc?.[charge.k] ?? null;
    const disc = appliedDiscount(gross, discount);
    const net = gross - disc;
    const fine = isFee
      ? 0
      : st === "late"
        ? fineFor(net, charge.dueIso ?? today, today, rules)
        : st === "paid"
          ? Number(ops.payInfo?.[charge.k]?.fine) || 0
          : 0;
    return {
      ...charge,
      st,
      gross,
      disc,
      discount: disc ? discount : null,
      fine,
      ...(!isFee && rules.finesEnabled && charge.dueIso
        ? { fineFrom: fineFrom(charge.dueIso, rules) }
        : {}),
      amt: net + fine,
    };
  });
}

export function classStatus(cls: any, ops: Operations) {
  if (ops.cancelledT?.[cls.id]) return "cancel";
  const today = todayIso();
  if (cls.ed < today) return "done";
  if (cls.sd > today) return "soon";
  return "active";
}

// Attendance marks are stored per class session: the item id is
// "<YYYY-MM-DD>:<class id>:<student id>" and its value the status
// (P presente, F falta, A atraso, J justificada). No record = not marked.

export const ATTENDANCE_STATUSES = ["P", "F", "A", "J"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const attendanceKey = (
  date: string,
  classId: string,
  studentId: string,
) => `${date}:${classId}:${studentId}`;

export function parseAttendanceKey(key: string) {
  const match = /^(\d{4}-\d{2}-\d{2}):([^:]+):([^:]+)$/.exec(key);
  return match
    ? { date: match[1], classId: match[2], studentId: match[3] }
    : null;
}

export const attendanceMark = (
  classId: string,
  studentId: string,
  ops: Operations,
  date: string = todayIso(),
): AttendanceStatus | null =>
  ops.att?.[attendanceKey(date, classId, studentId)] ?? null;

export type AttendanceEntry = {
  date: string;
  classId: string;
  studentId: string;
  status: AttendanceStatus;
};

/** Every attendance mark, optionally limited to one class and/or student. */
export function attendanceEntries(
  ops: Operations,
  { classId, studentId }: { classId?: string; studentId?: string } = {},
): AttendanceEntry[] {
  const entries: AttendanceEntry[] = [];
  for (const [key, status] of Object.entries(ops.att ?? {})) {
    const parsed = parseAttendanceKey(key);
    if (
      !parsed ||
      !(ATTENDANCE_STATUSES as readonly string[]).includes(status as string) ||
      (classId && parsed.classId !== classId) ||
      (studentId && parsed.studentId !== studentId)
    )
      continue;
    entries.push({ ...parsed, status: status as AttendanceStatus });
  }
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

/** A student's marks across classes, newest first, from the stored records. */
export const attendanceHistory = (
  marks: readonly { id: string; status?: unknown }[],
  studentId: string,
) =>
  marks
    .flatMap(({ id, status }) => {
      const parsed = parseAttendanceKey(id);
      return parsed?.studentId === studentId
        ? [
            {
              class_id: parsed.classId,
              student_id: studentId,
              date: parsed.date,
              status: String(status),
            },
          ]
        : [];
    })
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || a.class_id.localeCompare(b.class_id),
    );

export type AttendanceSummary = Record<AttendanceStatus, number> & {
  total: number;
  /** Share of marked sessions attended (present or late), 0–100; null when nothing is marked. */
  rate: number | null;
};

export function summariseAttendance(
  entries: readonly { status: AttendanceStatus }[],
): AttendanceSummary {
  const counts = { P: 0, F: 0, A: 0, J: 0 };
  for (const entry of entries) counts[entry.status]++;
  const total = entries.length;
  return {
    ...counts,
    total,
    rate: total
      ? Math.round(((counts.P + counts.A) / total) * 1000) / 10
      : null,
  };
}

export const attendanceRate = (
  studentId: string,
  ops: Operations,
  classId?: string,
) => summariseAttendance(attendanceEntries(ops, { studentId, classId })).rate;

/** The grades of a student in a class, read with the plan of its course. */
export function gradeSummary(
  cls: { id: string; course?: string } | undefined,
  studentId: string,
  ops: Operations,
  courses: readonly any[],
) {
  const classId = cls?.id ?? "";
  const plan = planOf(courses.find((course) => course.id === cls?.course));
  const scores = readScores(
    ops.grades?.[classId + studentId],
    ops.exam?.[studentId + classId],
  );
  const result = gradeResult(plan, scores);
  return {
    plan,
    scores,
    result: result.status,
    average: result.frequency,
    final: result.final,
    detail: result,
  };
}

export const expenseStatus = (expense: any) =>
  expense.status === "due" && expense.due < todayIso()
    ? "overdue"
    : expense.status;

export const expenseReferenceDate = (expense: any): string =>
  expense.paid || expense.due;

export const EXPENSE_CATEGORIES: readonly (readonly [
  string,
  string,
  string,
])[] = [
  ["ren", "Renda e instalações", "home"],
  ["sal", "Salários", "badge"],
  ["com", "Comissões de professores", "percent"],
  ["ene", "Electricidade e água", "bolt"],
  ["net", "Internet e telefone", "wifi"],
  ["sw", "Software e subscrições", "cloud"],
  ["did", "Material didáctico", "menu_book"],
  ["cons", "Consumíveis de escritório", "inventory_2"],
  ["eq", "Equipamento", "devices"],
  ["man", "Manutenção e obras", "construction"],
  ["mkt", "Marketing e publicidade", "campaign"],
  ["tra", "Transporte", "directions_car"],
  ["imp", "Impostos e taxas", "gavel"],
  ["lim", "Limpeza e segurança", "cleaning_services"],
  ["ban", "Encargos bancários", "credit_card"],
  ["out", "Outros", "more_horiz"],
];

const categoryLabel = (id: string) =>
  EXPENSE_CATEGORIES.find((entry) => entry[0] === id)?.[1] ?? id;

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  create: "Criação",
  update: "Alteração",
  delete: "Remoção",
  cancel: "Anulação",
  pay: "Pagamento",
  login: "Sessão",
  export: "Exportação",
  perm: "Acessos",
};

export type ListQuery = {
  sort: { key: string; desc: boolean }[] | null;
  q: string;
  filters: Record<string, string[]>;
};

export type ViewContext = {
  data: ManagementData;
  wire: WireData;
  ops: Operations;
  query: ListQuery;
  pathParams: Record<string, string>;
};

type Row = { item: WireItem; value: any };

type SortValue = string | number;

export type ListView = {
  rows(context: ViewContext): Row[] | null;
  filters: Record<
    string,
    (row: Row, values: string[], context: ViewContext) => boolean
  >;
  search?: (row: Row) => string;
  sorts: Record<string, (row: Row, context: ViewContext) => SortValue>;
  defaultSort: string[];
  tieBreak?: string[];
};

const zip = (context: ViewContext, name: string, values: any[]): Row[] => {
  const byId = new Map(context.wire[name].map((item) => [item.id, item]));
  return values
    .filter((value) => byId.has(value.id))
    .map((value) => ({ item: byId.get(value.id)!, value }));
};

const oneOf = (value: unknown, values: string[]) =>
  values.includes(String(value));

const flag = (values: string[]) => values[0] === "true";

const findClass = (context: ViewContext, id: string) =>
  context.data.records.turmas.find((item: any) => item.id === id) ??
  context.data.records.pastTurmas.find((item: any) => item.id === id);

const CLASS_STATUS_RANK: Record<string, number> = {
  active: 0,
  soon: 0,
  done: 1,
  cancel: 2,
};

const studentsView: ListView = {
  rows: (context) =>
    zip(context, "students", context.data.records.students as any[]),
  filters: {
    class_id: ({ value }, values) =>
      value.turmas.some((id: string) => values.includes(id)),
    status: ({ value }, values, context) =>
      oneOf(
        studentListStatus(value, context.ops, context.data.records as any),
        values,
      ),
    enrollment_year: ({ value }, values) =>
      enrolledYears(value).some((year) => values.includes(year)),
    // "from,to" (ISO dates, either may be empty): any of the student's classes
    // runs during the period.
    class_period: ({ value }, [from = "", to = ""], context) =>
      value.turmas.some((id: string) =>
        classInPeriod(findClass(context, id), from, to),
      ),
  },
  search: ({ value }) => value.name + value.code + (value.bi || ""),
  sorts: {
    name: ({ value }) => value.name,
    class: ({ value }, context) => {
      const filter = context.query.filters.class_id;
      return value.turmas
        .filter((id: string) => !filter || filter.includes(id))
        .map((id: string) => {
          const cls = findClass(context, id);
          return cls ? cls.name + " · " + cls.time.slice(0, 5) : "";
        })
        .join(", ");
    },
    phone: ({ value }) => value.phone || "",
    status: ({ value }, context) =>
      studentListStatus(value, context.ops, context.data.records as any),
  },
  defaultSort: ["+name"],
};

const classesView: ListView = {
  rows: (context) =>
    zip(context, "classes", [
      ...context.data.records.turmas,
      ...context.data.records.pastTurmas,
    ] as any[]),
  filters: {
    status: ({ value }, values, context) => {
      const status = classStatus(value, context.ops);
      return values.some((wanted) =>
        wanted === "active"
          ? CLASS_STATUS_RANK[status] === 0
          : wanted === "cancelled"
            ? status === "cancel"
            : status === wanted,
      );
    },
    period_from: ({ value }, values) => value.ed >= values[0] + "-01-01",
    period_to: ({ value }, values) => value.sd <= values[0] + "-12-31",
    course_id: ({ value }, values) => oneOf(value.course, values),
    teacher_name: ({ value }, values) => oneOf(value.prof, values),
    teacher_id: ({ value }, values) => oneOf(value.profId, values),
  },
  search: ({ value }) => value.name + " " + value.prof,
  sorts: {
    name: ({ value }) => value.name,
    time_slot: ({ value }) => value.time,
    teacher_name: ({ value }) => value.prof,
    start_date: ({ value }) => value.sd,
    occupancy: ({ value }) => value.n / value.cap,
    status: ({ value }, context) =>
      CLASS_STATUS_RANK[classStatus(value, context.ops)],
  },
  defaultSort: ["+status", "-start_date"],
};

const EXPENSE_STATUS_RANK: Record<string, number> = {
  overdue: 0,
  due: 1,
  expected: 2,
  paid: 3,
  cancel: 4,
};

const expensesView: ListView = {
  rows: (context) => zip(context, "expenses", context.data.finance.L as any[]),
  filters: {
    category: ({ value }, values) => oneOf(value.cat, values),
    payment_method: ({ value }, values) => oneOf(value.method, values),
    recurring_expense_id: ({ value }, values) => oneOf(value.recId, values),
    status: ({ value }, values) =>
      values.some((wanted) =>
        wanted === "due"
          ? value.status === "due"
          : expenseStatus(value) === wanted,
      ),
    reference_date_from: ({ value }, values) =>
      expenseReferenceDate(value) >= values[0],
    reference_date_to: ({ value }, values) =>
      expenseReferenceDate(value) <= values[0],
    due_date_from: ({ value }, values) => value.due >= values[0],
    due_date_to: ({ value }, values) => value.due <= values[0],
    amount_min: ({ value }, values) => value.amt >= +values[0],
    amount_max: ({ value }, values) => value.amt <= +values[0],
    has_documents: ({ value }, values) =>
      value.docs?.length > 0 === flag(values),
    recurring: ({ value }, values) => !!value.recId === flag(values),
  },
  search: ({ value }) =>
    value.title +
    " " +
    (value.supplier || "") +
    " " +
    (value.notes || "") +
    " " +
    (value.ref || "") +
    " " +
    categoryLabel(value.cat),
  sorts: {
    reference_date: ({ value }) => expenseReferenceDate(value),
    paid_date: ({ value }) => value.paid || "",
    title: ({ value }) => value.title,
    category: ({ value }) => categoryLabel(value.cat),
    amount: ({ value }) => value.amt,
    status: ({ value }) => EXPENSE_STATUS_RANK[expenseStatus(value)] ?? 9,
  },
  defaultSort: ["-reference_date"],
};

const auditEventsView: ListView = {
  rows: (context) =>
    zip(context, "audit-events", context.data.admin.audit as any[]),
  filters: {
    user_name: ({ value }, values) => oneOf(value.user, values),
    module_label: ({ value }, values) => oneOf(value.mod, values),
    action: ({ value }, values) => oneOf(value.act, values),
    centre_id: ({ value }, values) => oneOf(value.centre, values),
    occurred_from: ({ value }, values) => value.ts.slice(0, 10) >= values[0],
    occurred_to: ({ value }, values) => value.ts.slice(0, 10) <= values[0],
  },
  search: ({ value }) =>
    value.desc +
    " " +
    value.user +
    " " +
    value.before +
    " " +
    value.after +
    " " +
    value.ip,
  sorts: {
    occurred_at: ({ value }) => value.ts,
    user_name: ({ value }) => value.user,
    module_label: ({ value }) => value.mod,
    action: ({ value }) => AUDIT_ACTION_LABELS[value.act] ?? value.act,
  },
  defaultSort: ["-occurred_at"],
};

const signInsView: ListView = {
  rows: (context) =>
    context.wire["sign-ins"].map((item) => ({ item, value: item })),
  filters: {
    user_id: ({ value }, values) => oneOf(value.user_id, values),
    signed_in_from: ({ value }, values) =>
      String(value.signed_in_at).slice(0, 10) >= values[0],
    signed_in_to: ({ value }, values) =>
      String(value.signed_in_at).slice(0, 10) <= values[0],
  },
  search: ({ value }) => value.user_name + " " + value.email,
  sorts: {
    signed_in_at: ({ value }) => value.signed_in_at,
    user_name: ({ value }) => value.user_name,
    token_expires_at: ({ value }) => value.token_expires_at,
  },
  defaultSort: ["-signed_in_at"],
  tieBreak: ["-signed_in_at"],
};

const CHARGE_STATUS_RANK: Record<string, number> = {
  late: 0,
  pending: 1,
  paid: 2,
  cancel: 3,
};

export function tuitionCharges(data: ManagementData, ops: Operations) {
  const records = data.records as any;
  return (records.students as any[]).flatMap((student) =>
    studentCharges(student, records, ops)
      .filter((charge) => !isEnrolmentFeeKey(charge.k))
      .map((charge) => ({
        id: charge.k,
        student_id: student.id,
        student_name: student.name,
        student_code: student.code,
        class_id: charge.classId ?? null,
        course_id: charge.courseId ?? null,
        class_label: charge.turma,
        description: charge.item,
        amount: { amount: charge.amt, currency: CURRENCY },
        gross_amount: {
          amount: charge.gross ?? charge.amt,
          currency: CURRENCY,
        },
        discount_amount: { amount: charge.disc ?? 0, currency: CURRENCY },
        discount_percent: charge.discount?.pct ?? null,
        discount_reason: charge.discount?.reason ?? null,
        fine_amount: { amount: charge.fine ?? 0, currency: CURRENCY },
        fine_from: charge.fineFrom ?? null,
        due_date: charge.dueIso ?? null,
        due_year: Number((charge.dueIso ?? "").slice(0, 4)) || null,
        due_month: Number((charge.dueIso ?? "").slice(5, 7)) || null,
        due_period: charge.period ?? null,
        due_label: charge.due,
        status: charge.st,
      })),
  );
}

const tuitionChargesView: ListView = {
  rows: (context) =>
    tuitionCharges(context.data, context.ops).map((item) => ({
      item,
      value: item,
    })),
  filters: {
    due_month_from: ({ value }, values) => value.due_month >= +values[0],
    due_month_to: ({ value }, values) => value.due_month <= +values[0],
    due_year: ({ value }, values) => oneOf(value.due_year, values),
    // "YYYY-MM" bounds, inclusive.
    due_period_from: ({ value }, values) =>
      (value.due_period ?? "") >= values[0],
    due_period_to: ({ value }, values) => (value.due_period ?? "") <= values[0],
    // ISO dates, inclusive.
    due_date_from: ({ value }, values) => (value.due_date ?? "") >= values[0],
    due_date_to: ({ value }, values) => (value.due_date ?? "") <= values[0],
    course_id: ({ value }, values) => oneOf(value.course_id, values),
    class_id: ({ value }, values) => oneOf(value.class_id, values),
    status: ({ value }, values) => oneOf(value.status, values),
    student_id: ({ value }, values) => oneOf(value.student_id, values),
  },
  search: ({ value }) =>
    value.student_name + "\n" + value.student_code + "\n" + value.description,
  sorts: {
    due_month: ({ value }) => value.due_date ?? "",
    due_date: ({ value }) => value.due_date ?? "",
    student_name: ({ value }) => value.student_name,
    amount: ({ value }) => value.amount.amount,
    status: ({ value }) => CHARGE_STATUS_RANK[value.status] ?? 9,
  },
  defaultSort: ["+due_date"],
  // Within a status (or a student), the oldest due date first.
  tieBreak: ["+due_date", "+student_name"],
};

const MARK_RANK = "PFJA";

const round = (value: number) => Math.round(value * 10) / 10;

export function classStudents(context: ViewContext, classId: string) {
  const cls = findClass(context, classId);
  // A finished class (archived, or past its end) lists its whole record.
  const finished =
    !(context.data.records.turmas as any[]).includes(cls) ||
    (cls?.ed ?? "") < todayIso();
  return classRoster(
    classId,
    context.data.records.students as any[],
    context.ops,
    finished,
  )
    .map(({ student }) => student)
    .map((student) => {
      const grade = gradeSummary(
        findClass(context, classId),
        student.id,
        context.ops,
        context.data.records.courses as any[],
      );
      return {
        id: student.id,
        name: student.name,
        code: student.code,
        attendance_mark: attendanceMark(
          classId,
          student.id,
          context.ops,
          context.query.filters.date?.[0] || todayIso(),
        ),
        attendance_rate: attendanceRate(student.id, context.ops, classId),
        average_score: grade.average === null ? null : round(grade.average),
        final_score: grade.final === null ? null : round(grade.final),
        exam_score: grade.detail.examUsed,
        result: grade.result,
        certificate_number:
          context.ops.grades?.[classId + student.id]?.cert?.no ?? null,
        _average: grade.average === null ? -1 : grade.average,
        _final: grade.final === null ? -1 : grade.final,
      };
    });
}

const classStudentsView: ListView = {
  rows: (context) => {
    const classId = context.pathParams.class_id;
    if (!findClass(context, classId)) return null;
    return classStudents(context, classId).map(
      ({ _average, _final, ...item }) => ({
        item,
        value: { ...item, _average, _final },
      }),
    );
  },
  filters: {
    attendance_mark: ({ value }, values) =>
      oneOf(value.attendance_mark, values),
    result: ({ value }, values) => oneOf(value.result, values),
    // Selects the session the attendance_mark column refers to.
    date: () => true,
  },
  search: ({ value }) => value.name + " " + value.code,
  sorts: {
    name: ({ value }) => value.name,
    attendance_rate: ({ value }) => value.attendance_rate ?? -1,
    attendance_mark: ({ value }) => {
      const rank = MARK_RANK.indexOf(value.attendance_mark);
      return rank < 0 ? MARK_RANK.length : rank;
    },
    average_score: ({ value }) => value._average,
    final_score: ({ value }) => value._final,
    result: ({ value }) => STATUS_RANK[value.result] ?? 9,
  },
  defaultSort: ["+name"],
};

export const LIST_VIEWS: Record<string, ListView> = {
  students: studentsView,
  classes: classesView,
  expenses: expensesView,
  "audit-events": auditEventsView,
  "sign-ins": signInsView,
  "tuition-charges": tuitionChargesView,
  "class-students": classStudentsView,
};

export const RESERVED_LIST_PARAMS = ["offset", "limit", "sort", "q"];

export function parseSort(
  raw: string | null,
  view: ListView | undefined,
): ListQuery["sort"] | string {
  if (raw === null || raw === "") return null;
  const keys = [];
  for (const part of raw.split(",")) {
    const match = /^([+-]?)([a-z][a-z0-9_]*)$/.exec(part.trim());
    if (!match || !view?.sorts[match[2]])
      return `sort key "${part}" is not supported.`;
    keys.push({ key: match[2], desc: match[1] === "-" });
  }
  return keys;
}

const toKeys = (list: string[]) =>
  list.map((entry) => ({
    key: entry.replace(/^[+-]/, ""),
    desc: entry.startsWith("-"),
  }));

const compare = (left: SortValue, right: SortValue) =>
  typeof left === "string" && typeof right === "string"
    ? comparePt(left, right)
    : (left as number) - (right as number);

export function runListView(
  view: ListView,
  context: ViewContext,
): WireItem[] | null {
  const rows = view.rows(context);
  if (!rows) return null;
  const { filters, q, sort } = context.query;
  const needle = q.trim().toLowerCase();
  const filtered = rows.filter(
    (row) =>
      Object.entries(filters).every(([name, values]) =>
        view.filters[name](row, values, context),
      ) &&
      (!needle || (view.search?.(row) ?? "").toLowerCase().includes(needle)),
  );
  if (!sort) return filtered.map(({ item }) => item);
  const keys = [...sort, ...toKeys(view.tieBreak ?? view.defaultSort)];
  const sorted = filtered
    .map((row) => ({
      row,
      values: keys.map(({ key }) => view.sorts[key](row, context)),
    }))
    .sort((a, b) => {
      for (let index = 0; index < keys.length; index++) {
        const result = compare(a.values[index], b.values[index]);
        if (result) return keys[index].desc ? -result : result;
      }
      return 0;
    });
  return sorted.map(({ row }) => row.item);
}
