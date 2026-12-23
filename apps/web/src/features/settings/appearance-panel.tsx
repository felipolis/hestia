'use client';

import { faCircleHalfStroke, faMoon, faSun } from '@fortawesome/free-solid-svg-icons';
import { LOCALES } from '@hestia/contracts';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Segmented } from '@/design/choices';
import { applyTheme, type Theme } from '@/lib/theme';
import { LANGUAGE_NAMES, useChangeLocale } from '@/lib/use-change-locale';
import { CurrencyChoice } from './currency-choice';
import { Panel } from './panel';

const THEMES = [
  { value: 'system', label: 'themeSystem', icon: faCircleHalfStroke },
  { value: 'light', label: 'themeLight', icon: faSun },
  { value: 'dark', label: 'themeDark', icon: faMoon },
] as const;

export function AppearancePanel({ initial }: { initial: Theme }) {
  const t = useTranslations('settings');
  const common = useTranslations('common');
  const locale = useLocale();
  const { change } = useChangeLocale(true);
  const [theme, setTheme] = useState(initial);
  const choose = (next: Theme) => {
    setTheme(next);
    applyTheme(next);
  };
  return (
    <Panel id="appearance" title={t('appearance')}>
      <Segmented
        label={t('theme')}
        options={THEMES.map(({ value, label, icon }) => ({ value, icon, label: t(label) }))}
        value={theme}
        onChange={choose}
        className="max-w-md"
      />
      <div className="flex max-w-md flex-col gap-2">
        <Segmented
          label={common('language')}
          options={LOCALES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
          value={locale}
          onChange={change}
        />
        <p className="text-sm text-soft">{t('languageHint')}</p>
      </div>
      <CurrencyChoice />
    </Panel>
  );
}
