'use client';

import { faGlobe } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { LOCALES } from '@hestia/contracts';
import clsx from 'clsx';
import { useLocale } from 'next-intl';
import { LANGUAGE_NAMES, useChangeLocale } from '@/lib/use-change-locale';

/** Offers the other language, by the name its speakers give it. */
export function LanguageSwitch({
  isSignedIn = false,
  className,
}: {
  isSignedIn?: boolean;
  className?: string;
}) {
  const current = useLocale();
  const { change, pending } = useChangeLocale(isSignedIn);
  return LOCALES.filter((locale) => locale !== current).map((locale) => (
    <button
      key={locale}
      type="button"
      lang={locale}
      disabled={pending}
      onClick={() => change(locale)}
      className={clsx(
        'focus-ring flex min-h-11 items-center gap-2 rounded-full px-3 font-medium transition-colors',
        className,
      )}
    >
      <FontAwesomeIcon icon={faGlobe} className="text-sm" />
      {LANGUAGE_NAMES[locale]}
    </button>
  ));
}
