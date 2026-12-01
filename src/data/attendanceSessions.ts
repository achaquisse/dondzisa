import { classMeetsOn } from "./insights.ts";

// Class sessions are the days a class meets (its weekdays label, e.g.
// "Seg · Qua · Sex") between its start and end dates.

const DAY_MS = 86_400_000;
const MAX_SESSIONS = 800;

const WEEKDAY_NAMES = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];
const MONTHS = [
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

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export const isIsoDate = (value: unknown): value is string =>
  typeof value === "string" && ISO.test(value);

const toTime = (iso: string) => Date.parse(iso + "T00:00:00Z");
const toIso = (time: number) => new Date(time).toISOString().slice(0, 10);

export const addDays = (iso: string, days: number) =>
  toIso(toTime(iso) + days * DAY_MS);

const maputoDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Maputo",
});

/** Today's date in Mozambique (the centres' time zone). */
export function todayInMaputo(now = new Date()) {
  return maputoDate.format(now);
}

export type SessionClass = { sd?: string; ed?: string; days?: string };

/** Every session of the class from its start up to `until` (inclusive). */
export function classSessions(cls: SessionClass, until: string): string[] {
  if (!isIsoDate(cls.sd) || !cls.days) return [];
  const last = isIsoDate(cls.ed) && cls.ed < until ? cls.ed : until;
  const sessions: string[] = [];
  for (
    let day = cls.sd;
    day <= last && sessions.length < MAX_SESSIONS;
    day = addDays(day, 1)
  )
    if (classMeetsOn(cls.days, day)) sessions.push(day);
  return sessions;
}

/** The latest session on or before today, or the first one if the class has not started. */
export function defaultSessionDate(cls: SessionClass, today: string) {
  const past = classSessions(cls, today);
  if (past.length) return past[past.length - 1];
  const upcoming = isIsoDate(cls.ed) ? classSessions(cls, cls.ed) : [];
  return upcoming[0] ?? today;
}

/** The neighbouring session before (-1) or after (+1) `date`, never past `today`. */
export function adjacentSession(
  cls: SessionClass,
  date: string,
  direction: -1 | 1,
  today: string,
): string | null {
  const sessions = classSessions(cls, today);
  if (direction < 0) {
    for (let i = sessions.length - 1; i >= 0; i--)
      if (sessions[i] < date) return sessions[i];
    return null;
  }
  return sessions.find((day) => day > date) ?? null;
}

/** 1-based session number of `date`, or null when the class does not meet that day. */
export function sessionNumber(cls: SessionClass, date: string) {
  const sessions = classSessions(cls, date);
  return sessions[sessions.length - 1] === date ? sessions.length : null;
}

/** "Sexta-feira, 30 Out 2026" */
export function longDateLabel(iso: string) {
  const date = new Date(toTime(iso));
  return `${WEEKDAY_NAMES[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "30 Out" */
export function shortDateLabel(iso: string) {
  const date = new Date(toTime(iso));
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
}

/** "Out 2026" for a YYYY-MM month key. */
export const monthLabel = (month: string) =>
  `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
