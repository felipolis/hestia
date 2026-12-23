import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { Messages } from './messages';

/** The title of a page, in the language of who opens it. */
export const titled =
  (page: keyof Messages['pages'], more?: Metadata) => async (): Promise<Metadata> => ({
    ...more,
    title: (await getTranslations('pages'))(page),
  });
