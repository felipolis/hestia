import type { Currency, Locale } from '@hestia/contracts';
import type { Cents, Month } from '@hestia/money';

interface DateFormat {
  /** "dezembro de 2026" */
  month: (month: Month) => string;
  /** "dezembro" */
  monthName: (month: Month) => string;
  /** "dez" */
  shortMonth: (month: Month) => string;
  /** "2026-12-05" as "5 de dez." */
  day: (date: string) => string;
  /** An instant, by the clock of the person. */
  moment: (iso: string) => string;
}

export interface Format extends DateFormat {
  /** "R$", "$" */
  symbol: string;
  /** "R$ 1.234,56" */
  money: (cents: Cents) => string;
  /** The same, with the cents apart, to be drawn smaller. */
  moneyParts: (cents: Cents) => { whole: string; cents: string };
  /** "1.234,56", as it is typed. */
  amount: (cents: Cents) => string;
  /** "R$ 1,2 mil", enough to read an axis. */
  shortMoney: (cents: Cents) => string;
}

function createDateFormat(locale: Locale): DateFormat {
  const date = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    return (text: string) => format.format(new Date(`${text.padEnd(10, '-01')}T00:00:00Z`));
  };
  const shortMonth = date({ month: 'short' });
  const moment = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  return {
    month: date({ month: 'long', year: 'numeric' }),
    monthName: date({ month: 'long' }),
    shortMonth: (month) => shortMonth(month).replace('.', ''),
    day: date({ day: 'numeric', month: 'short' }),
    moment: (iso) => moment.format(new Date(iso)),
  };
}

function createFormat(locale: Locale, currency: Currency): Format {
  const money = { style: 'currency', currency } as const;
  const full = new Intl.NumberFormat(locale, money);
  const compact = new Intl.NumberFormat(locale, {
    ...money,
    notation: 'compact',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
  const plain = new Intl.NumberFormat(locale, { minimumFractionDigits: 2 });
  return {
    ...DATE_FORMATS[locale],
    symbol: full.formatToParts(0).find(({ type }) => type === 'currency')?.value ?? currency,
    money: (cents) => full.format(cents / 100),
    moneyParts: (cents) => {
      const parts = full.formatToParts(cents / 100).map(({ value }) => value);
      return { whole: parts.slice(0, -2).join(''), cents: parts.slice(-2).join('') };
    },
    amount: (cents) => plain.format(cents / 100),
    shortMoney: (cents) => compact.format(cents / 100),
  };
}

const createFormats = (locale: Locale): Record<Currency, Format> => ({
  BRL: createFormat(locale, 'BRL'),
  USD: createFormat(locale, 'USD'),
  EUR: createFormat(locale, 'EUR'),
});

/** Dates only depend on the language. */
export const DATE_FORMATS: Record<Locale, DateFormat> = {
  en: createDateFormat('en'),
  'pt-BR': createDateFormat('pt-BR'),
};

export const FORMATS: Record<Locale, Record<Currency, Format>> = {
  en: createFormats('en'),
  'pt-BR': createFormats('pt-BR'),
};

/** For a month that starts a title. */
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
