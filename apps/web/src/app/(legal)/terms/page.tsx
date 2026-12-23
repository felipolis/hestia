import type { Locale } from '@hestia/contracts';
import { useLocale } from 'next-intl';
import { TermsInEnglish } from '@/features/legal/terms-en';
import { TermsInPortuguese } from '@/features/legal/terms-pt-br';
import { titled } from '@/i18n/titled';

export const generateMetadata = titled('terms');

const VERSIONS = { en: TermsInEnglish, 'pt-BR': TermsInPortuguese } satisfies Record<
  Locale,
  unknown
>;

export default function TermsPage() {
  const Version = VERSIONS[useLocale()];
  return <Version />;
}
