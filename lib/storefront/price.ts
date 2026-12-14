/** Parse a user-entered INR amount into integer paise without floating-point rounding. */
export function parseRupeesToPaise(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d{1,10}(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(paise) && paise >= 0 ? paise : null;
}
