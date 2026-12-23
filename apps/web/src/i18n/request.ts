import { chooseLocale, LOCALE_COOKIE } from '@hestia/contracts';
import { cookies, headers } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';
import { findMe, hasSession } from '@/lib/server-api';
import { MESSAGES } from './messages';
import type { en } from './messages/en';

/** The language of the account or, for a visitor, the one chosen here or asked by the browser. */
export default getRequestConfig(async () => {
  // The page itself tells when the API is out: the words for it have to come anyway.
  const me = (await hasSession()) ? await findMe().catch(() => null) : null;
  const chosen = me?.locale ?? (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = chooseLocale(chosen, (await headers()).get('accept-language'));
  return {
    locale,
    // The types follow the English sentences; here they are the same keys in either language.
    messages: MESSAGES[locale] as typeof en,
    timeZone: 'America/Sao_Paulo',
  };
});
