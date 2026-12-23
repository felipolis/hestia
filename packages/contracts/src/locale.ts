import { z } from 'zod';

/** The languages Hestia speaks. */
export const LOCALES = ['en', 'pt-BR'] as const;
export const localeSchema = z.enum(LOCALES);
export const updateLocaleSchema = z.object({ locale: localeSchema });
export type Locale = z.infer<typeof localeSchema>;

/** Keeps the language chosen in this browser, for whoever is not signed in. */
export const LOCALE_COOKIE = 'hestia-locale';

const speaks = (tag: string): Locale | undefined =>
  LOCALES.find((locale) => locale.split('-')[0] === tag.toLowerCase().split('-')[0]);

/** The language chosen before or, on a first visit, the one the browser prefers. */
export function chooseLocale(
  chosen: string | undefined,
  acceptLanguage: string | null | undefined,
): Locale {
  const known = LOCALES.find((locale) => locale === chosen);
  if (known) return known;
  const preferred = (acceptLanguage ?? '')
    .split(',')
    .map((part) => {
      const [tag = '', quality] = part.trim().split(/\s*;\s*q=/);
      return { tag, quality: quality === undefined ? 1 : Number(quality) || 0 };
    })
    .filter(({ quality }) => quality > 0)
    .sort((a, b) => b.quality - a.quality);
  for (const { tag } of preferred) {
    const locale = speaks(tag);
    if (locale) return locale;
  }
  return 'en';
}
