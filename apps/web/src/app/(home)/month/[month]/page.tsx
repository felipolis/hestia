import { isMonth } from '@hestia/money';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { MonthScreen } from '@/features/month/month-screen';
import { capitalize, DATE_FORMATS } from '@/i18n/format';
import { Preload } from '@/lib/preload';
import { queries } from '@/lib/queries';
import { askFor } from '@/lib/server-api';

export async function generateMetadata({ params }: PageProps<'/month/[month]'>): Promise<Metadata> {
  const { month } = await params;
  if (!isMonth(month)) return { title: (await getTranslations('pages'))('month') };
  return { title: capitalize(DATE_FORMATS[await getLocale()].month(month)) };
}

export default async function MonthPage({ params }: PageProps<'/month/[month]'>) {
  const { month } = await params;
  if (!isMonth(month)) notFound();
  return (
    <Preload queries={[queries.month(month, askFor)]}>
      <MonthScreen month={month} />
    </Preload>
  );
}
