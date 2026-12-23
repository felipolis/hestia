'use client';

import type { MonthView } from '@hestia/contracts';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Notice } from '@/design/notice';
import { useFormat } from '@/i18n/use-format';

const SHOWN = 3;

/** Reminds of what stayed open in the months before, which this one already counts as settled. */
export function Unsettled({ months }: { months: MonthView['unsettled'] }) {
  const t = useTranslations('month');
  const format = useFormat();
  if (months.length === 0) return null;
  const count = months.reduce((sum, month) => sum + month.count, 0);
  const links = (
    <>
      {months.slice(0, SHOWN).map(({ month }, index) => (
        <span key={month}>
          {index > 0 && ', '}
          <Link
            href={`/month/${month}`}
            className="focus-ring rounded-md font-semibold underline underline-offset-4"
          >
            {format.month(month)}
          </Link>
        </span>
      ))}
      {months.length > SHOWN && t('olderMonths')}
    </>
  );
  return <Notice tone="tip">{t.rich('unsettled', { count, months: () => links })}</Notice>;
}
