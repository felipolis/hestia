'use client';

import type { ReactNode } from 'react';
import { CurrencyContext } from '@/i18n/use-format';
import { useSetup } from '@/lib/use-setup';

/** Writes every amount inside it in the currency of the home. */
export function HomeCurrency({ children }: { children: ReactNode }) {
  return <CurrencyContext value={useSetup().currency}>{children}</CurrencyContext>;
}
