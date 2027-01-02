import { isoLabel } from "./tuition.ts";

// Intl formatters and collators are costly to build (each one loads locale
// data), and the view model calls these helpers hundreds of times per render.
// Build each one once and reuse it.

const ptCollator = new Intl.Collator("pt");

/** Same order as `a.localeCompare(b, "pt")`, without building a collator per call. */
export const comparePt = (a: string, b: string) => ptCollator.compare(a, b);

const currencyFormats = new Map<string, Intl.NumberFormat>();

/** Whole meticais in the given UI language, e.g. "1 500 MZN". */
export function formatMzn(amount: number, language: string) {
  let format = currencyFormats.get(language);
  if (!format) {
    format = new Intl.NumberFormat(language, {
      style: "currency",
      currency: "MZN",
      maximumFractionDigits: 0,
    });
    currencyFormats.set(language, format);
  }
  return format.format(Math.round(amount));
}

const maputoDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Maputo",
});
const maputoTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Maputo",
  hour: "2-digit",
  minute: "2-digit",
});

/** "2026-10-01": the day of `date` in Maputo. */
export const maputoDay = (date: Date) => maputoDate.format(date);

/** "09:58": the time of `date` in Maputo. */
export const maputoClock = (date: Date) => maputoTime.format(date);

const instantOf = (value: unknown) => {
  const date = new Date(typeof value === "string" ? value : NaN);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** "01 Out 2026" in Maputo; empty without a valid instant. */
export function instantDayLabel(value: unknown): string {
  const date = instantOf(value);
  return date ? isoLabel(maputoDate.format(date)) : "";
}

/** "01 Out 2026, 09:58" in Maputo; empty without a valid instant. */
export function instantLabel(value: unknown): string {
  const date = instantOf(value);
  return date ? instantDayLabel(value) + ", " + maputoTime.format(date) : "";
}

/** Now as the API writes instants: "2026-10-01T07:58:12Z". */
export const nowInstant = () =>
  new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
