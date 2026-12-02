/**
 * Monthly tuition (mensalidades).
 *
 * The tuition of a course is its monthly price (`course.price`). Every
 * enrolment in a class is charged one tuition per month of the class period
 * (start date to end date), generated as soon as the student is enrolled so
 * that months can be paid in advance.
 *
 * Each centre decides, in its settings, which months are not charged:
 *  - months before the student enrolled (enrolment in the middle of a course);
 *  - the first month, when the student enrols (or the class starts) after the
 *    middle of the month (`cutoffDay`);
 *  - the last month, when the class ends before the middle of the month.
 *
 * Fines (multas), when the centre enables them, add a percentage of the
 * tuition to a charge still unpaid a number of days after its due date.
 */

/** The tuition rules of a centre (centre settings). */
export type TuitionRules = {
  /** Day of the month each tuition is due (clamped to the month's length). */
  dueDay: number;
  /** "Middle of the month": the day from which a month is not charged. */
  cutoffDay: number;
  /** Months before the enrolment date are not charged. */
  skipBeforeEnrolment: boolean;
  /** The month the student enrols (or the class starts) after `cutoffDay` is not charged. */
  skipLateStartMonth: boolean;
  /** The month a class ends before `cutoffDay` is not charged. */
  skipEarlyEndMonth: boolean;
  /** Whether fines are charged on late tuition. */
  finesEnabled: boolean;
  /** Fine as a percentage of the tuition (after discount). */
  finePercent: number;
  /** Days after the due date from which the fine applies. */
  fineAfterDays: number;
};

export const DEFAULT_TUITION_RULES: TuitionRules = {
  dueDay: 5,
  cutoffDay: 15,
  skipBeforeEnrolment: true,
  skipLateStartMonth: true,
  skipEarlyEndMonth: true,
  finesEnabled: false,
  finePercent: 10,
  fineAfterDays: 5,
};

const intIn = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max
    ? value
    : fallback;

const numIn = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max
    ? value
    : fallback;

const flag = (value: unknown, fallback: boolean) =>
  typeof value === "boolean" ? value : fallback;

/** The tuition rules stored in the centre settings (`cs`), with defaults. */
export function tuitionRules(settings: any): TuitionRules {
  const cs = settings && typeof settings === "object" ? settings : {};
  const d = DEFAULT_TUITION_RULES;
  return {
    dueDay: intIn(cs.tuitionDueDay, 1, 28, d.dueDay),
    cutoffDay: intIn(cs.tuitionCutoffDay, 1, 31, d.cutoffDay),
    skipBeforeEnrolment: flag(
      cs.tuitionSkipBeforeEnrolment,
      d.skipBeforeEnrolment,
    ),
    skipLateStartMonth: flag(
      cs.tuitionSkipLateStartMonth,
      d.skipLateStartMonth,
    ),
    skipEarlyEndMonth: flag(cs.tuitionSkipEarlyEndMonth, d.skipEarlyEndMonth),
    finesEnabled: flag(cs.finesEnabled, d.finesEnabled),
    finePercent: numIn(cs.finePercent, 0, 100, d.finePercent),
    fineAfterDays: intIn(cs.fineAfterDays, 0, 365, d.fineAfterDays),
  };
}

export const MONTH_NAMES_LONG = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const SHORT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

export const isIsoDate = (value: unknown): value is string =>
  typeof value === "string" && ISO.test(value);

const pad = (n: number) => String(n).padStart(2, "0");

const daysIn = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

/** "2026-10-05" → "05 Out 2026". */
export const isoLabel = (iso: string) => {
  const m = ISO.exec(iso);
  return m ? `${m[3]} ${SHORT[+m[2] - 1]} ${m[1]}` : iso;
};

/** Days from `from` to `to` (ISO dates). */
export const daysBetween = (from: string, to: string) =>
  Math.round(
    (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 864e5,
  );

/** ISO date `days` after `iso`. */
export const addDays = (iso: string, days: number) =>
  new Date(Date.parse(iso + "T00:00:00Z") + days * 864e5)
    .toISOString()
    .slice(0, 10);

/** ISO date `months` months after `iso`, the day before (end of a period). */
export function periodEnd(iso: string, months: number): string {
  const m = ISO.exec(iso);
  if (!m || !(months > 0)) return "";
  const year = +m[1],
    month = +m[2] - 1 + months;
  const y = year + Math.floor(month / 12),
    mo = (month % 12) + 1;
  const day = Math.min(+m[3], daysIn(y, mo));
  return addDays(`${y}-${pad(mo)}-${pad(day)}`, -1);
}

/** One month of tuition of an enrolment. */
export type TuitionMonth = {
  /** "YYYY-MM". */
  period: string;
  year: number;
  /** 1–12. */
  month: number;
  /** Due date (ISO). */
  due: string;
  /** "Mensalidade de Outubro 2026". */
  label: string;
};

/**
 * The months charged for an enrolment in `cls` made on `since` (ISO; when
 * missing, the student counts as enrolled from the start of the class).
 */
export function tuitionMonths(
  cls: { sd?: string; ed?: string } | null | undefined,
  since: string | null | undefined,
  rules: TuitionRules,
): TuitionMonth[] {
  if (!cls || !isIsoDate(cls.sd)) return [];
  const start = cls.sd;
  const end = isIsoDate(cls.ed) && cls.ed >= start ? cls.ed : start;
  const enrolled = isIsoDate(since) ? since : null;
  // The student attends from the later of the enrolment and the class start.
  const effective =
    rules.skipBeforeEnrolment && enrolled && enrolled > start
      ? enrolled
      : start;
  if (effective > end) return [];
  const months: TuitionMonth[] = [];
  let y = +effective.slice(0, 4),
    m = +effective.slice(5, 7);
  const lastY = +end.slice(0, 4),
    lastM = +end.slice(5, 7);
  while (y < lastY || (y === lastY && m <= lastM)) {
    months.push({
      period: `${y}-${pad(m)}`,
      year: y,
      month: m,
      due: `${y}-${pad(m)}-${pad(Math.min(rules.dueDay, daysIn(y, m)))}`,
      label: `Mensalidade de ${MONTH_NAMES_LONG[m - 1]} ${y}`,
    });
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  // A course that runs within a single month is always charged once.
  if (
    months.length > 1 &&
    rules.skipEarlyEndMonth &&
    +end.slice(8) < rules.cutoffDay
  )
    months.pop();
  if (
    months.length > 1 &&
    rules.skipLateStartMonth &&
    +effective.slice(8) > rules.cutoffDay
  )
    months.shift();
  // The first month is not due before the student enrolled.
  if (months.length && enrolled && months[0].due < enrolled)
    months[0] = { ...months[0], due: enrolled };
  return months;
}

/** The key of the tuition charge of an enrolment for a month. */
export const tuitionKey = (
  studentId: string,
  classId: string,
  period: string,
) => `${studentId}-${classId}-${period.replace("-", "")}`;

/** Whether a charge key is a tuition charge (new format). */
export const isTuitionKey = (key: string) => /-\d{6}$/.test(key);

/**
 * The fine owed on a tuition of `net` due on `due` when it is still unpaid on
 * `today` (0 when fines are off or not yet due).
 */
export function fineFor(
  net: number,
  due: string,
  today: string,
  rules: TuitionRules,
): number {
  if (!rules.finesEnabled || !(net > 0) || !rules.finePercent) return 0;
  if (daysBetween(due, today) <= rules.fineAfterDays) return 0;
  return Math.round((net * rules.finePercent) / 100);
}

/** The date from which a fine applies to a tuition due on `due`. */
export const fineFrom = (due: string, rules: TuitionRules) =>
  addDays(due, rules.fineAfterDays + 1);
