'use client';

import type { Entry, PaymentMethod } from '@hestia/contracts';
import type { Month } from '@hestia/money';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Segmented } from '@/design/choices';
import { Dialog } from '@/design/dialog';
import { EntryList } from '@/features/month/entry-groups';
import { sum } from '@/features/month/groups';
import { useFormat } from '@/i18n/use-format';

export interface Bill {
  month: Month;
  entries: Entry[];
}

/** What is inside the bill of this month and of the next one. */
export function BillDialog({
  card,
  bills,
  isOpen,
  onClose,
}: {
  card: PaymentMethod;
  bills: Bill[];
  isOpen: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('cards');
  const format = useFormat();
  const [month, setMonth] = useState(bills[0]?.month ?? '');
  const entries = bills.find((bill) => bill.month === month)?.entries ?? [];
  return (
    <Dialog title={t('billTitle', { name: card.name })} isOpen={isOpen} onClose={onClose}>
      <Segmented
        label={t('billOf')}
        hideLabel
        options={bills.map((bill) => ({ value: bill.month, label: format.month(bill.month) }))}
        value={month}
        onChange={setMonth}
      />
      <div className="mt-4 overflow-hidden rounded-card bg-surface">
        <p className="flex items-baseline justify-between gap-3 px-4 pt-4 pb-2 font-bold font-display">
          <span className="text-lg">{t('total')}</span>
          <span className="text-2xl">{format.money(sum(entries))}</span>
        </p>
        {entries.length > 0 ? (
          <EntryList month={month} entries={entries} />
        ) : (
          <p className="px-4 pb-5 text-soft">{t('noPurchases')}</p>
        )}
      </div>
    </Dialog>
  );
}
