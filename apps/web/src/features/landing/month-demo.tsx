'use client';

import type { Category, Entry, PaymentMethod } from '@juno/contracts';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EntryRow } from '@/features/month/entry-row';
import { groupEntries } from '@/features/month/groups';
import type { Messages } from '@/i18n/messages';
import { useFormat } from '@/i18n/use-format';

type DemoName = keyof Messages['landing']['demo'];

const category = (id: DemoName, icon: Category['icon'], color: Category['color']) => ({
  ...{ id, name: id, icon, color, direction: 'expense' as const, archived: false },
});
/** The names here are keys of the translations: each language has its own. */
const CATEGORIES = [
  category('bills', 'light', 'honey'),
  category('internet', 'internet', 'sky'),
  category('leisure', 'music', 'iris'),
  category('health', 'dentist', 'teal'),
  category('gifts', 'gift', 'rose'),
];
const METHODS: PaymentMethod[] = [
  {
    id: 'pix',
    kind: 'pix',
    name: 'Pix',
    color: 'teal',
    closingDay: null,
    dueDay: null,
    archived: false,
  },
  {
    id: 'card',
    kind: 'credit_card',
    name: 'Nubank',
    color: 'grape',
    closingDay: 3,
    dueDay: 10,
    archived: false,
  },
];
const monthly = { kind: 'monthly', seriesId: '', until: null } as const;
type DemoEntry = Entry & { description: DemoName };
const entry = (
  changes: Partial<DemoEntry> & Pick<DemoEntry, 'id' | 'description' | 'amount'>,
): DemoEntry => ({
  direction: 'expense',
  month: '2026-12',
  date: null,
  categoryId: null,
  paymentMethodId: 'pix',
  note: '',
  paid: false,
  estimated: false,
  repeat: { kind: 'once' },
  ...changes,
});
const ENTRIES = [
  entry({
    ...{ id: '1', description: 'electricity', amount: 18_642, categoryId: 'bills', paid: true },
    ...{ date: '2026-12-10', repeat: { ...monthly, variable: true } },
  }),
  entry({
    ...{ id: '2', description: 'internet', amount: 9_990, categoryId: 'internet', paid: true },
    ...{ date: '2026-12-12', repeat: { ...monthly, variable: false } },
  }),
  entry({
    ...{ id: '3', description: 'music', amount: 2_390, categoryId: 'leisure' },
    ...{ paymentMethodId: 'card', repeat: { ...monthly, variable: false } },
  }),
  entry({
    ...{ id: '4', description: 'dentist', amount: 27_900, categoryId: 'health' },
    ...{ paymentMethodId: 'card', date: '2026-10-21' },
    repeat: { kind: 'installments', seriesId: '', number: 3, count: 6 },
  }),
  entry({
    ...{ id: '5', description: 'gift', amount: 12_000, categoryId: 'gifts' },
    date: '2026-12-20',
  }),
];

/** The real list of the app, with made-up bills, for the visitor to pay. */
export function MonthDemo() {
  const t = useTranslations('landing');
  const groupName = useTranslations('groups');
  const format = useFormat();
  const [entries, setEntries] = useState(ENTRIES);
  const setPaid = (id: string, paid: boolean) =>
    setEntries(entries.map((each) => (each.id === id ? { ...each, paid } : each)));
  const missing = entries.reduce((sum, { paid, amount }) => sum + (paid ? 0 : amount), 0);
  const categories = CATEGORIES.map((each) => ({ ...each, name: t(`demo.${each.name}`) }));
  const named = entries.map((each) => ({ ...each, description: t(`demo.${each.description}`) }));
  const groups = groupEntries(named, 'repeat', { categories, paymentMethods: METHODS });
  return (
    <div className="flex flex-col gap-3 rounded-[2rem] bg-mint p-3 sm:p-5">
      <p className="px-2 py-1 font-display font-semibold text-coal text-xl" aria-live="polite">
        {missing > 0 ? t('toPay', { amount: format.money(missing) }) : t('allPaid')}
      </p>
      {groups.map(({ key, heading, entries: inside }) => (
        <section
          key={key}
          aria-label={heading && groupName(heading)}
          className="rounded-card bg-surface pt-3"
        >
          <h3 className="px-5 font-semibold">{heading && groupName(heading)}</h3>
          <ul className="divide-y-2 divide-sunken pb-1.5">
            {inside.map((each) => (
              <EntryRow
                key={each.id}
                entry={each}
                category={categories.find(({ id }) => id === each.categoryId)}
                method={METHODS.find(({ id }) => id === each.paymentMethodId)}
                onPaidChange={(paid) => setPaid(each.id, paid)}
                onOpen={() => setPaid(each.id, !each.paid)}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
