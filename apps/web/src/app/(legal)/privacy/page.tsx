import type { Locale } from '@hestia/contracts';
import { useLocale } from 'next-intl';
import { PrivacyInEnglish } from '@/features/legal/privacy-en';
import { PrivacyInPortuguese } from '@/features/legal/privacy-pt-br';
import { titled } from '@/i18n/titled';

export const generateMetadata = titled('privacy');

const VERSIONS = { en: PrivacyInEnglish, 'pt-BR': PrivacyInPortuguese } satisfies Record<
  Locale,
  unknown
>;

export default function PrivacyPage() {
  const Version = VERSIONS[useLocale()];
  return <Version />;
}
