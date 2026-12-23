import { LOCALE_COOKIE, type Locale } from '@hestia/contracts';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { api } from './api';
import { Problem } from './problem';

export const LANGUAGE_NAMES: Record<Locale, string> = { en: 'English', 'pt-BR': 'Português' };

const YEAR = 60 * 60 * 24 * 365;

/** False when the session is already over: whoever is here is a visitor. */
async function keepInAccount(locale: Locale): Promise<boolean> {
  try {
    await api.put('/account/locale', { locale });
    return true;
  } catch (error) {
    if (error instanceof Problem) return false;
    throw error;
  }
}

/** Changes the language of the account or, for a visitor, only of this browser. */
export function useChangeLocale(isSignedIn: boolean) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const change = (locale: Locale) =>
    startTransition(async () => {
      const isKept = isSignedIn && (await keepInAccount(locale));
      if (!isKept) {
        // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is not in every browser yet
        document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${YEAR}; samesite=lax`;
      }
      startTransition(() => router.refresh());
    });
  return { change, pending };
}
