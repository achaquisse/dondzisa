/**
 * Annual enrolments (matrículas).
 *
 * A student is enrolled for one or more calendar years; each year has its own
 * enrolment fee charge. Students recorded before enrolments were annual carry
 * no `years` list and count as enrolled for the year the demo data describes
 * (BASE_ENROLMENT_YEAR), whose fee charge keeps the historic `<id>-i` key.
 */

/** The school year the tuition charges of the app describe. */
export const BASE_ENROLMENT_YEAR = 2026;

/** Month (0-based) from which enrolments for the following year open. */
export const NEXT_YEAR_OPENS_MONTH = 10; // Novembro

export type EnrolmentYearOptions = {
  /** Years a new enrolment may be made for, oldest first. */
  years: number[];
  /** The year selected by default. */
  preferred: number;
};

/**
 * The years an enrolment can be made for on `now`: the current year and,
 * from November on, the following one, which is then the default.
 */
export function enrolmentYearOptions(
  now: Date = new Date(),
): EnrolmentYearOptions {
  const year = now.getFullYear();
  return now.getMonth() >= NEXT_YEAR_OPENS_MONTH
    ? { years: [year, year + 1], preferred: year + 1 }
    : { years: [year], preferred: year };
}

/** The years a student is enrolled for, oldest first. */
export function studentEnrolmentYears(student: any): number[] {
  const years = student?.years;
  if (!Array.isArray(years)) return [BASE_ENROLMENT_YEAR];
  return [...new Set(years.map(Number).filter(Number.isInteger))].sort(
    (a, b) => a - b,
  );
}

/** How an annual enrolment was cancelled. */
export type CancelledEnrolment = {
  /** Day of the cancellation, e.g. "01 Dez 2026". */
  date: string;
  reason: string;
  /** Whether the enrolment fee paid was returned to the student. */
  refunded: boolean;
  /** Amount returned (MZN); 0 when nothing was paid or it was kept. */
  amount: number;
  by: string;
};

/** The cancelled enrolments of a student, by year. */
export function cancelledEnrolments(
  student: any,
): Record<string, CancelledEnrolment> {
  const value = student?.yearsCancelled;
  return value && typeof value === "object" && !Array.isArray(value)
    ? value
    : {};
}

/** Years whose enrolment was cancelled, oldest first. */
export function cancelledEnrolmentYears(student: any): number[] {
  return Object.keys(cancelledEnrolments(student))
    .map(Number)
    .filter(Number.isInteger)
    .sort((a, b) => a - b);
}

/** Whether the period of a class touches `year` (undated classes do). */
export function classInYear(cls: any, year: number): boolean {
  if (!cls?.sd) return true;
  const from = +String(cls.sd).slice(0, 4),
    to = +String(cls.ed || cls.sd).slice(0, 4);
  return from <= year && to >= year;
}

/**
 * The years from `todayIso` on in which `cls` runs: the current year for an
 * undated class and the last year of a class that has already ended.
 */
export function classRemainingYears(cls: any, todayIso: string): number[] {
  const now = +String(todayIso).slice(0, 4);
  if (!cls?.sd) return [now];
  const from = +String(cls.sd).slice(0, 4),
    to = +String(cls.ed || cls.sd).slice(0, 4);
  const years: number[] = [];
  for (let year = Math.max(from, now); year <= to; year++) years.push(year);
  return years.length ? years : [to];
}

/**
 * Whether a class can take enrolments for `year` on `todayIso`: it has not
 * ended yet and runs until that year or later (by its end date). Classes
 * without an end date are open.
 */
export function classOpenForYear(
  cls: any,
  year: number,
  todayIso: string,
): boolean {
  const end = String(cls?.ed || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end)) return true;
  return end >= todayIso && +end.slice(0, 4) >= year;
}

const SHORT_MONTHS = [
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

/** "2026-06-22" → "22 Jun 2026"; "" for anything else. */
export function isoDayLabel(iso: unknown): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ""));
  return m ? `${m[3]} ${SHORT_MONTHS[+m[2] - 1]} ${m[1]}` : "";
}

/** "01 Dez 2026" for `now`. */
export function dayLabel(now: Date = new Date()): string {
  return (
    String(now.getDate()).padStart(2, "0") +
    " " +
    SHORT_MONTHS[now.getMonth()] +
    " " +
    now.getFullYear()
  );
}

/** Whether `student` is enrolled for `year`. */
export function isEnrolledFor(student: any, year: number): boolean {
  return studentEnrolmentYears(student).includes(year);
}

/** The key of the enrolment fee charge of `studentId` for `year`. */
export function enrolmentFeeKey(studentId: string, year: number): string {
  return year === BASE_ENROLMENT_YEAR
    ? `${studentId}-i`
    : `${studentId}-i${year}`;
}

/** Whether a charge key is an enrolment fee (of any year). */
export function isEnrolmentFeeKey(key: string): boolean {
  return /-i(\d{4})?$/.test(key);
}

/**
 * The enrolment fee charges of `student`, one per enrolled year.
 *
 * `legacyActive` says whether the base-year fee of a student without an
 * explicit `years` list is shown: historically it was listed only for
 * students with a current class.
 */
export function enrolmentFeeCharges(
  student: any,
  fee: number,
  legacyActive: boolean,
): Array<{
  k: string;
  item: string;
  amt: number;
  due: string;
  st: string;
  turma: string;
}> {
  const explicit = Array.isArray(student?.years);
  const cancelled = cancelledEnrolments(student);
  // Cancelled years keep their fee in the history: settled as "Anulado" when
  // it was returned or never paid, "Pago" when the centre kept it.
  const years = [
    ...new Set([
      ...studentEnrolmentYears(student),
      ...cancelledEnrolmentYears(student),
    ]),
  ].sort((a, b) => a - b);
  return years
    .filter((year) => explicit || legacyActive || year !== BASE_ENROLMENT_YEAR)
    .map((year) => ({
      k: enrolmentFeeKey(student.id, year),
      item:
        "Taxa de inscrição " +
        year +
        (cancelled[year] ? " · matrícula anulada" : ""),
      amt: fee,
      due: year === BASE_ENROLMENT_YEAR ? "15 Jan" : "15 Jan " + year,
      // The base year's fee was settled before the data begins; later years
      // are due until a payment is registered.
      st: year === BASE_ENROLMENT_YEAR ? "paid" : "pending",
      turma: "Anual · todos os cursos",
    }));
}
