'use client';

import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faArrowTrendUp,
  faCalendarCheck,
  faCalendarDay,
  faRepeat,
  faScissors,
  faTag,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { Entry } from '@juno/contracts';
import type { Month } from '@juno/money';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/design/button';
import { CategoryTile, ColorDot } from '@/design/swatches';
import { useEntryDialog } from '@/features/entry-form/entry-dialog';
import { useFormat } from '@/i18n/use-format';
import { useSetup } from '@/lib/use-setup';
import { EntryRow } from './entry-row';
import type { EntryGroup, GroupKind } from './groups';
import { RestingFold } from './resting';
import { usePaidChange } from './use-entry-actions';
import { useGroupName } from './use-group-name';

const KIND_ICONS: Record<GroupKind, IconDefinition> = {
  variable: faArrowTrendUp,
  fixed: faRepeat,
  ending: faCalendarCheck,
  installments: faScissors,
  once: faTag,
  yearly: faCalendarDay,
};

export function EntryGroups({
  month,
  groups,
  resting,
}: {
  month: Month;
  groups: EntryGroup[];
  /** Yearly bills of other months, always at the end. */
  resting: Entry[];
}) {
  const t = useTranslations('groups');
  const joins = groups.at(-1)?.kind === 'yearly';
  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <Group key={group.key} month={month} group={group}>
          {group.kind === 'yearly' && <RestingFold month={month} entries={resting} />}
        </Group>
      ))}
      {!joins && resting.length > 0 && (
        <section aria-label={t('yearly')} className="overflow-hidden rounded-card bg-surface">
          <header className="flex items-center gap-3 px-4 pt-4">
            <KindBadge kind="yearly" />
            <h3 className="font-semibold text-lg leading-tight">{t('yearly')}</h3>
          </header>
          <RestingFold month={month} entries={resting} />
        </section>
      )}
    </div>
  );
}

function Group({
  month,
  group,
  children,
}: {
  month: Month;
  group: EntryGroup;
  children?: ReactNode;
}) {
  const t = useTranslations();
  const format = useFormat();
  const changePaid = usePaidChange(month);
  const name = useGroupName()(group);
  const { method, entries, total, paid } = group;
  const isBill = method?.kind === 'credit_card';
  const isPaid = entries.every((entry) => entry.paid);
  return (
    <section aria-label={name} className="overflow-hidden rounded-card bg-surface">
      <header className="flex items-center gap-3 px-4 pt-4 pb-2">
        <GroupBadge group={group} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-lg leading-tight">{name}</h3>
          <p className="text-sm text-soft">
            {isBill && `${t('month.dueDay', { day: method.dueDay ?? 1 })} · `}
            {paid === total
              ? t('month.allPaid')
              : t('month.missing', { amount: format.money(total - paid) })}
          </p>
        </div>
        {isBill && (
          <Button
            size="small"
            look={isPaid ? 'quiet' : 'secondary'}
            onPress={() => changePaid({ entries, paid: !isPaid, paymentMethodId: method.id })}
          >
            {isPaid ? t('common.undo') : t('month.payBill')}
          </Button>
        )}
        <p className="font-semibold font-display text-lg">{format.money(total)}</p>
      </header>
      <EntryList month={month} entries={entries} />
      {children}
    </section>
  );
}

function GroupBadge({ group: { kind, category, method } }: { group: EntryGroup }) {
  if (category) return <CategoryTile icon={category.icon} color={category.color} size="small" />;
  if (method) return <ColorDot color={method.color} className="mx-2 size-4" />;
  return kind ? <KindBadge kind={kind} /> : null;
}

function KindBadge({ kind }: { kind: GroupKind }) {
  return (
    <span className="grid h-10 w-8.5 shrink-0 place-items-center rounded-egg bg-sky-far pt-1 text-ink text-sm">
      <FontAwesomeIcon icon={KIND_ICONS[kind]} />
    </span>
  );
}

export function EntryList({ month, entries }: { month: Month; entries: Entry[] }) {
  const { categoryById, methodById } = useSetup();
  const { edit } = useEntryDialog();
  const changePaid = usePaidChange(month);
  return (
    <ul className="@container divide-y-2 divide-sunken pb-1.5">
      {entries.map((entry) => (
        <EntryRow
          key={entry.id}
          entry={entry}
          category={categoryById.get(entry.categoryId ?? '')}
          method={methodById.get(entry.paymentMethodId ?? '')}
          onPaidChange={(paid) => changePaid({ entries: [entry], paid })}
          onOpen={() => edit(entry)}
        />
      ))}
    </ul>
  );
}
