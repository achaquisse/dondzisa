import { currentMonth, currentYear, shiftMonth } from "./today.ts";

/** A range of months ("YYYY-MM"), both included. */
export type Period = { from: string; to: string };

export const isMonth = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

/** How many months a period covers. */
export const monthCount = ({ from, to }: Period) =>
  (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
  Number(to.slice(5, 7)) -
  Number(from.slice(5, 7)) +
  1;

/** Every month of a period, in order. */
export const monthsOf = (period: Period) =>
  Array.from({ length: monthCount(period) }, (_, index) =>
    shiftMonth(period.from, index),
  );

/** The period of the same length `steps` periods later (earlier if negative). */
export function shiftPeriod(period: Period, steps: number): Period {
  const months = steps * monthCount(period);
  return {
    from: shiftMonth(period.from, months),
    to: shiftMonth(period.to, months),
  };
}

/** The day `day` of a month (ISO), or its last day in shorter months. */
export function dayOfMonth(month: string, day: unknown) {
  const [year, value] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, value, 0)).getUTCDate();
  const wanted = Math.min(last, Math.max(1, Number(day) || 1));
  return `${month}-${String(wanted).padStart(2, "0")}`;
}

/** The last `count` months, the current one included. */
export const lastMonths = (count: number): Period => ({
  from: shiftMonth(currentMonth(), 1 - count),
  to: currentMonth(),
});

/**
 * "Out 2026", "Ago – Out 2026" or "Ago 2026 – Jan 2027", given the names of
 * the twelve months.
 */
export function periodLabel({ from, to }: Period, names: readonly string[]) {
  const name = (month: string) => names[Number(month.slice(5, 7)) - 1];
  const year = (month: string) => month.slice(0, 4);
  if (from === to) return `${name(to)} ${year(to)}`;
  return year(from) === year(to)
    ? `${name(from)} – ${name(to)} ${year(to)}`
    : `${name(from)} ${year(from)} – ${name(to)} ${year(to)}`;
}

export type PeriodPreset = Period & { label: string };

/**
 * The periods offered by Despesas and Relatórios, counted from today: recent
 * months, the coming ones, this year and the one before. `years` adds others
 * that have something to show.
 */
export function periodPresets(years: Iterable<string> = []): PeriodPreset[] {
  const month = currentMonth();
  const year = currentYear();
  const all = [...new Set([year, String(Number(year) - 1), ...years])]
    .filter((item) => /^\d{4}$/.test(item))
    .sort()
    .reverse();
  return [
    { label: "Este mês", from: month, to: month },
    {
      label: "Mês anterior",
      from: shiftMonth(month, -1),
      to: shiftMonth(month, -1),
    },
    { label: "Últimos 3 meses", ...lastMonths(3) },
    { label: "Últimos 6 meses", ...lastMonths(6) },
    { label: "Últimos 12 meses", ...lastMonths(12) },
    {
      label: "Próximos 6 meses",
      from: shiftMonth(month, 1),
      to: shiftMonth(month, 6),
    },
    ...all.map((item) => ({
      label: "Ano " + item,
      from: item + "-01",
      to: item + "-12",
    })),
  ];
}

/**
 * The recurring expenses to expect in those of `months` still to come, as
 * expense records: each active one not yet registered in that month. They
 * only feed forecasts: the server registers each one when its month begins.
 */
export function expectedRecurring(
  months: readonly string[],
  expenses: readonly any[],
  recurring: readonly any[],
) {
  const now = currentMonth();
  const registered = new Set(
    expenses
      .filter((item) => item.recId)
      .map((item) => item.recId + " " + String(item.due).slice(0, 7)),
  );
  return months
    .filter((month) => month > now)
    .flatMap((month) =>
      recurring
        .filter((item) => item.active && !registered.has(item.id + " " + month))
        .map((item) => ({
          id: item.id + " " + month,
          cat: item.cat,
          title: item.title,
          supplier: item.supplier,
          amt: Number(item.amt) || 0,
          due: dayOfMonth(month, item.day),
          paid: "",
          method: item.method,
          status: "expected",
          recId: item.id,
          docs: [],
        })),
    );
}
