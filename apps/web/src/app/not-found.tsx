import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { buttonClass } from '@/design/button-class';
import { EmptyState } from '@/features/shell/screen-parts';

export default function NotFoundPage() {
  const t = useTranslations('notFound');
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <EmptyState
        mood="searching"
        title={t('title')}
        action={
          <Link href="/" className={buttonClass()}>
            {t('home')}
          </Link>
        }
      >
        {t('text')}
      </EmptyState>
    </main>
  );
}
