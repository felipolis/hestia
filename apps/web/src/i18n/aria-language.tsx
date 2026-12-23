'use client';

import type { Locale } from '@hestia/contracts';
import type { ReactNode } from 'react';
import { I18nProvider } from 'react-aria-components';

/** The language of what the components say to a screen reader. */
export function AriaLanguage({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <I18nProvider locale={locale}>{children}</I18nProvider>;
}
