/** A month of the calendar written as "2026-12", which also sorts in order. */
export type Month = string;

const MONTH_PATTERN = /^(20\d{2})-(0[1-9]|1[0-2])$/;
export function isMonth(text: string): text is Month {
  return MONTH_PATTERN.test(text);
}

function toIndex(month: Month): number {
  return Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;
}

export function addMonths(month: Month, amount: number): Month {
  const index = toIndex(month) + amount;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** How many months from the first to the second; negative when the second comes earlier. */
export function monthsBetween(from: Month, to: Month): number {
  return toIndex(to) - toIndex(from);
}

export function monthRange(from: Month, to: Month): Month[] {
  return Array.from({ length: Math.max(0, monthsBetween(from, to) + 1) }, (_, index) =>
    addMonths(from, index),
  );
}

export function monthOf(date: string): Month {
  return date.slice(0, 7);
}

export function daysIn(month: Month): number {
  return new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
}

/** The date of that day in the month, or of its last day when the month is shorter. */
export function dateIn(month: Month, day: number): string {
  return `${month}-${String(Math.min(day, daysIn(month))).padStart(2, '0')}`;
}

/** Today's date for a person in Brazil, whatever the clock of the machine says. */
export function today(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(now);
}
