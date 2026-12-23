import { z } from 'zod';
import type { Locale } from './locale.js';

/** What a home counts in. It only changes how the amounts are written: nothing is converted. */
export const CURRENCIES = ['BRL', 'USD', 'EUR'] as const;
export const currencySchema = z.enum(CURRENCIES);
export const updateCurrencySchema = z.object({ currency: currencySchema });
export type Currency = z.infer<typeof currencySchema>;

/** The currency until the person chooses one. */
export const DEFAULT_CURRENCIES: Record<Locale, Currency> = { en: 'USD', 'pt-BR': 'BRL' };
