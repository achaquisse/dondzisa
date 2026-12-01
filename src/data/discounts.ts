// Discounts on charges (enrolment fee, monthly tuition).
//
// A discount is granted when a charge is paid (at enrolment or when a tuition
// payment is registered). It is stored per charge key in operations.disc:
//   { pct: number | null, amt: number, reason, by, date }
// `amt` is the discount in MZN at the time it was granted; `pct` is kept when
// the discount was given as a percentage. 100% leaves the charge settled at 0.

export type DiscountKind = "pct" | "amt";

export type StoredDiscount = {
  pct: number | null;
  amt: number;
  reason: string;
  by?: string;
  date?: string;
};

export const DISCOUNT_REASONS = [
  "Bolsa de estudo",
  "Irmãos inscritos",
  "Filho de funcionário",
  "Pagamento antecipado",
  "Campanha promocional",
  "Dificuldades financeiras",
] as const;

export const MIN_REASON_LENGTH = 3;
export const MAX_REASON_LENGTH = 200;

const number = (raw: unknown) => {
  const text = String(raw ?? "")
    .trim()
    .replace(/\s/g, "")
    .replace(",", ".");
  return text === "" ? NaN : Number(text);
};

/**
 * Validates a discount for a charge of `gross` MZN.
 * Returns the discount (rounded to whole MZN) or an error message for the user.
 */
export function evaluateDiscount(
  kind: DiscountKind,
  raw: unknown,
  gross: number,
): { amt: number; pct: number | null } | { error: string } {
  const value = number(raw);
  if (!Number.isFinite(value) || value < 0)
    return { error: "Indique um desconto válido" };
  if (kind === "pct") {
    if (value > 100) return { error: "O desconto não pode exceder 100%" };
    return { amt: Math.round((gross * value) / 100), pct: value };
  }
  if (value > gross)
    return { error: "O desconto não pode exceder o valor a pagar" };
  return {
    amt: Math.round(value),
    pct: null,
  };
}

/** The reason is required whenever a discount is given. */
export function reasonError(reason: unknown) {
  const text = String(reason ?? "").trim();
  if (text.length < MIN_REASON_LENGTH) return "Indique o motivo do desconto";
  if (text.length > MAX_REASON_LENGTH)
    return `O motivo deve ter no máximo ${MAX_REASON_LENGTH} caracteres`;
  return null;
}

/**
 * Splits a discount over several charges in proportion to their value; the
 * rounding remainder goes to the last charge so the parts add up exactly.
 */
export function allocateDiscount(total: number, grosses: number[]) {
  const sum = grosses.reduce((a, b) => a + b, 0);
  if (!sum) return grosses.map(() => 0);
  let left = Math.min(total, sum);
  return grosses.map((gross, index) => {
    if (index === grosses.length - 1) return Math.min(gross, left);
    const part = Math.min(gross, Math.round((total * gross) / sum));
    left -= part;
    return part;
  });
}

/** Discount applied to a charge, never more than its value. */
export function appliedDiscount(
  gross: number,
  stored: StoredDiscount | undefined | null,
) {
  if (!stored || !Number.isFinite(stored.amt)) return 0;
  return Math.max(0, Math.min(gross, Math.round(stored.amt)));
}

/** "50% · Bolsa de estudo", "200 MTn · Irmãos inscritos" */
export function discountLabel(
  stored: StoredDiscount,
  format: (n: number) => string,
) {
  const value =
    stored.pct !== null && stored.pct !== undefined
      ? String(stored.pct).replace(".", ",") + "%"
      : format(stored.amt);
  return value + (stored.reason ? " · " + stored.reason : "");
}
