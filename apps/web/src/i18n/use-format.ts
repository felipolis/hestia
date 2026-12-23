'use client';

import { type Currency, DEFAULT_CURRENCIES } from '@hestia/contracts';
import { useLocale } from 'next-intl';
import { createContext, useContext } from 'react';
import { FORMATS, type Format } from './format';

/** The currency of the home, or null for a visitor, who has none yet. */
export const CurrencyContext = createContext<Currency | null>(null);

export function useCurrency(): Currency {
  const locale = useLocale();
  return useContext(CurrencyContext) ?? DEFAULT_CURRENCIES[locale];
}

/** How money and dates are written here: the language of the page, the currency of the home. */
export function useFormat(): Format {
  return FORMATS[useLocale()][useCurrency()];
}
