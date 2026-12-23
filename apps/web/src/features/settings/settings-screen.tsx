'use client';

import { useTranslations } from 'next-intl';
import { ScreenTitle } from '@/features/shell/screen-parts';
import type { Theme } from '@/lib/theme';
import { AccountPanel } from './account-panel';
import { AppearancePanel } from './appearance-panel';
import { CategoriesPanel } from './categories-panel';
import { ConfirmIdentityProvider } from './confirm-identity';
import { DataPanel } from './data-panel';
import { SecurityPanel } from './security-panel';

const SECTIONS = ['categories', 'data', 'appearance', 'account', 'security'] as const;

export function SettingsScreen({ theme }: { theme: Theme }) {
  const t = useTranslations('settings');
  return (
    <ConfirmIdentityProvider>
      <ScreenTitle>{t('title')}</ScreenTitle>
      <nav aria-label={t('sections')} className="-mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ul className="flex gap-2">
          {SECTIONS.map((id) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="focus-ring grid min-h-11 place-items-center whitespace-nowrap rounded-full bg-sunken px-4 font-semibold text-sm hover:bg-line"
              >
                {t(id)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex max-w-4xl flex-col gap-5">
        <CategoriesPanel />
        <DataPanel />
        <AppearancePanel initial={theme} />
        <AccountPanel />
        <SecurityPanel />
      </div>
    </ConfirmIdentityProvider>
  );
}
