import { maputoClock, maputoDay } from "./intl.ts";
import { isoLabel } from "./tuition.ts";

/**
 * The day and time the app works with: what is late, which month is current,
 * the date and number of a receipt.
 *
 * They are the real ones in Maputo, read each time they are needed (the app
 * may stay open overnight; never keep them in a module constant). Only the
 * demonstration fixes them, because its data describes one day
 * (DEMO_TODAY, see mockServer.ts).
 */
let fixed: { day: string; time: string } | null = null;

/** The day and time the demonstration data describes. */
export const DEMO_TODAY = "2026-10-01";
export const DEMO_TIME = "16:38";

/** Makes the app work with one day and time; `null` goes back to the real ones. */
export function fixToday(day: string | null, time: string = DEMO_TIME) {
  fixed = day === null ? null : { day, time };
}

/** Today (ISO), e.g. "2027-01-02". */
export const todayIso = () => fixed?.day ?? maputoDay(new Date());

/** The time now, "HH:MM". */
export const timeNow = () => fixed?.time ?? maputoClock(new Date());

/** Today as the app writes dates, e.g. "02 Jan 2027". */
export const todayLabel = () => isoLabel(todayIso());

/** The current year, e.g. "2027". */
export const currentYear = () => todayIso().slice(0, 4);

/** The current month, e.g. "2027-01". */
export const currentMonth = () => todayIso().slice(0, 7);

/** The number of the next receipt, e.g. "2027/42". */
export const receiptNumber = (counter: unknown) =>
  currentYear() + "/" + (Number(counter) || 1);

/** "YYYY-MM" `delta` months after `month`. */
export function shiftMonth(month: string, delta: number) {
  const [year, value] = month.split("-").map(Number);
  const index = year * 12 + (value - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}
