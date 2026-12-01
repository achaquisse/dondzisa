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
