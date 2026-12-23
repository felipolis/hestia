import type { Locale } from '@hestia/contracts';
import type { Cents, Month } from '@hestia/money';
import { useLocale } from 'next-intl';

export interface Format {
  /** "R$ 1.234,56" */
  money: (cents: Cents) => string;
  /** The same, with the cents apart, to be drawn smaller. */
  moneyParts: (cents: Cents) => { whole: string; cents: string };
  /** "1.234,56", as it is typed. */
  amount: (cents: Cents) => string;
  /** "R$ 1,2 mil", enough to read an axis. */
  shortMoney: (cents: Cents) => string;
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

/** Money is in reais in every language: only the way of writing it changes. */
function createFormat(locale: Locale): Format {
  const money = { style: 'currency', currency: 'BRL' } as const;
  const currency = new Intl.NumberFormat(locale, money);
  const compact = new Intl.NumberFormat(locale, {
    ...money,
    notation: 'compact',
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  });
  const plain = new Intl.NumberFormat(locale, { minimumFractionDigits: 2 });
  const date = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    return (text: string) => format.format(new Date(`${text.padEnd(10, '-01')}T00:00:00Z`));
  };
  const shortMonth = date({ month: 'short' });
  const moment = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  return {
    money: (cents) => currency.format(cents / 100),
    moneyParts: (cents) => {
      const parts = currency.formatToParts(cents / 100).map(({ value }) => value);
      return { whole: parts.slice(0, -2).join(''), cents: parts.slice(-2).join('') };
    },
    amount: (cents) => plain.format(cents / 100),
    shortMoney: (cents) => compact.format(cents / 100),
    month: date({ month: 'long', year: 'numeric' }),
    monthName: date({ month: 'long' }),
    shortMonth: (month) => shortMonth(month).replace('.', ''),
    day: date({ day: 'numeric', month: 'short' }),
    moment: (iso) => moment.format(new Date(iso)),
  };
}

export const FORMATS: Record<Locale, Format> = {
  en: createFormat('en'),
  'pt-BR': createFormat('pt-BR'),
};

/** How numbers and dates are written in the language of the page. */
export const useFormat = (): Format => FORMATS[useLocale()];

/** For a month that starts a title. */
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
