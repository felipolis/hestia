import type { Locale as KnownLocale } from '@hestia/contracts';
import type { en } from './messages/en';

// A key that does not exist, or a value left out of a sentence, becomes an error of the types.
declare module 'next-intl' {
  interface AppConfig {
    Locale: KnownLocale;
    Messages: typeof en;
  }
}
