'use client';

import { faBoxArchive, faBoxOpen, faCheck, faPen, faPlus } from '@fortawesome/free-solid-svg-icons';
import type { PaymentMethod } from '@juno/contracts';
import { addMonths, type Month } from '@juno/money';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button, IconButton } from '@/design/button';
import { ColorDot } from '@/design/swatches';
import { useToast } from '@/design/toast';
import { useEntryDialog } from '@/features/entry-form/entry-dialog';
import { sum } from '@/features/month/groups';
import { usePaidChange } from '@/features/month/use-entry-actions';
import { EmptyState, ScreenTitle } from '@/features/shell/screen-parts';
import { useFormat } from '@/i18n/use-format';
import { api } from '@/lib/api';
import { queries } from '@/lib/queries';
import { useProblemText } from '@/lib/use-problem-text';
import { useSetup } from '@/lib/use-setup';
import { BillDialog } from './bill-dialog';
import { CreditCard } from './credit-card';
import { PaymentMethodDialog } from './payment-method-dialog';

function useArchive() {
  const client = useQueryClient();
  const t = useTranslations('common');
  const describe = useProblemText();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, archived }: PaymentMethod) =>
      api.patch(`/setup/payment-methods/${id}`, { archived: !archived }),
    onError: (error) => toast(describe(error), true),
    onSuccess: (_, { archived }) => toast(t(archived ? 'backInUse' : 'archived')),
    onSettled: () => client.invalidateQueries({ queryKey: queries.setup().queryKey }),
  }).mutate;
}

export function CardsScreen({ month }: { month: Month }) {
  const t = useTranslations();
  const { paymentMethods } = useSetup();
  const [editing, setEditing] = useState<PaymentMethod | 'new' | null>(null);
  const archive = useArchive();
  const active = paymentMethods.filter(({ archived }) => !archived);
  const cards = active.filter(({ kind }) => kind === 'credit_card');
  const others = active.filter(({ kind }) => kind !== 'credit_card');
  const archived = paymentMethods.filter((method) => method.archived);

  const kindName = ({ kind }: PaymentMethod) => t(`paymentKinds.${kind}`);
  const list = (methods: PaymentMethod[]) => (
    <ul className="divide-y-2 divide-sunken overflow-hidden rounded-card bg-surface">
      {methods.map((method) => (
        <li key={method.id} className="flex items-center gap-3 py-2 pr-2 pl-5">
          <ColorDot color={method.color} className="size-4" />
          <p className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{method.name}</span>
            {method.name !== kindName(method) && (
              <span className="text-sm text-soft">{kindName(method)}</span>
            )}
          </p>
          <IconButton
            icon={faPen}
            label={t('common.edit', { name: method.name })}
            onPress={() => setEditing(method)}
          />
          <IconButton
            icon={method.archived ? faBoxOpen : faBoxArchive}
            label={t(method.archived ? 'common.unarchive' : 'common.archive', {
              name: method.name,
            })}
            onPress={() => archive(method)}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <ScreenTitle
        aside={
          <Button icon={faPlus} onPress={() => setEditing('new')}>
            {t('common.add')}
          </Button>
        }
      >
        {t('cards.title')}
      </ScreenTitle>
      <div className="flex flex-col gap-10">
        {cards.length > 0 ? (
          <ul className="grid gap-6 sm:grid-cols-2 2xl:grid-cols-3">
            {cards.map((card) => (
              <CardBill
                key={card.id}
                card={card}
                month={month}
                onEdit={() => setEditing(card)}
                onArchive={() => archive(card)}
              />
            ))}
          </ul>
        ) : (
          <EmptyState mood="searching" title={t('cards.emptyTitle')}>
            {t('cards.emptyText')}
          </EmptyState>
        )}
        <section aria-labelledby="others">
          <h2 id="others" className="mb-3 font-semibold text-2xl">
            {t('cards.others')}
          </h2>
          {list(others)}
        </section>
        {archived.length > 0 && (
          <section aria-labelledby="archived">
            <h2 id="archived" className="mb-3 font-semibold text-2xl">
              {t('cards.archivedTitle')}
            </h2>
            {list(archived)}
          </section>
        )}
      </div>
      <PaymentMethodDialog
        isOpen={editing !== null}
        method={editing === 'new' ? null : editing}
        onClose={() => setEditing(null)}
      />
    </>
  );
}

function CardBill({
  card,
  month,
  onEdit,
  onArchive,
}: {
  card: PaymentMethod;
  month: Month;
  onEdit: () => void;
  onArchive: () => void;
}) {
  const t = useTranslations();
  const format = useFormat();
  const { create } = useEntryDialog();
  const [isOpen, setIsOpen] = useState(false);
  const next = addMonths(month, 1);
  const { data: now } = useQuery(queries.month(month));
  const { data: later } = useQuery(queries.month(next));
  const changePaid = usePaidChange(month);
  const billOf = (view: typeof now) =>
    view?.entries.filter(
      ({ direction, paymentMethodId }) => direction === 'expense' && paymentMethodId === card.id,
    ) ?? [];
  const entries = billOf(now);
  const nextEntries = billOf(later);
  const isPaid = entries.length > 0 && entries.every(({ paid }) => paid);
  return (
    <li className="flex flex-col gap-3 rounded-[2rem] bg-surface p-3">
      <CreditCard
        name={card.name}
        color={card.color}
        dueDay={card.dueDay ?? 1}
        bill={sum(entries)}
        isPaid={isPaid}
      />
      <div className="flex items-center justify-between gap-2 pl-2">
        <p className="text-soft">
          {t.rich('cards.closes', {
            day: card.closingDay ?? 1,
            month: format.month(next),
            amount: format.money(sum(nextEntries)),
            strong: (chunks) => <strong className="text-ink">{chunks}</strong>,
          })}
        </p>
        <Button size="small" look="secondary" className="shrink-0" onPress={() => setIsOpen(true)}>
          {t('cards.seePurchases')}
        </Button>
      </div>
      <div className="flex items-center gap-1">
        <Button
          size="small"
          look="secondary"
          icon={isPaid ? undefined : faCheck}
          isDisabled={entries.length === 0}
          onPress={() => changePaid({ entries, paid: !isPaid, paymentMethodId: card.id })}
        >
          {t(isPaid ? 'common.undo' : 'cards.payBill')}
        </Button>
        <IconButton
          icon={faPlus}
          label={t('cards.addPurchase', { name: card.name })}
          onPress={() => create({ month, paymentMethodId: card.id })}
          className="ml-auto text-soft data-[hovered]:bg-sunken data-[hovered]:text-ink"
        />
        <IconButton icon={faPen} label={t('common.edit', { name: card.name })} onPress={onEdit} />
        <IconButton
          icon={faBoxArchive}
          label={t('common.archive', { name: card.name })}
          onPress={onArchive}
        />
      </div>
      <BillDialog
        card={card}
        bills={[
          { month, entries },
          { month: next, entries: nextEntries },
        ]}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </li>
  );
}
