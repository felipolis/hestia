/** Money is always a whole number of cents. Nothing here ever holds a fraction. */
export type Cents = number;

/** The largest amount one entry may hold: 999,999,999.99. */
export const MAX_CENTS: Cents = 99_999_999_999;

/** Reads what a person types ("1.234,5", "R$ 92,40", "$1,234.56"), or null when it is not money. */
export function parseCents(text: string): Cents | null {
  const compact = text.replace(/R\$|US\$|[$€\s]/g, '');
  const match = /^(-?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(compact);
  const plain = match ?? /^(-?)(\d{1,3}(?:,\d{3})+|\d+)\.(\d{1,2})$/.exec(compact);
  if (!plain) return null;
  const [, sign, whole = '', fraction = ''] = plain;
  const cents = Number(whole.replace(/[.,]/g, '')) * 100 + Number(fraction.padEnd(2, '0'));
  if (cents > MAX_CENTS) return null;
  return sign && cents ? -cents : cents;
}

/** Splits a total in equal parts; the leftover cents go one by one to the first parts. */
export function splitCents(total: Cents, parts: number): Cents[] {
  const base = Math.floor(total / parts);
  const leftover = total - base * parts;
  return Array.from({ length: parts }, (_, index) => base + (index < leftover ? 1 : 0));
}
