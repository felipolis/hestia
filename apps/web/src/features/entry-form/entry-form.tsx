'use client';

import { faArrowDown, faArrowUp, faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import {
  createEntrySchema,
  type Direction,
  type Entry,
  type EntryScope,
  updateEntrySchema,
} from '@hestia/contracts';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '@/design/button';
import { ChoiceChips, Segmented, Switch } from '@/design/choices';
import { Confirmation } from '@/design/dialog';
import { Field } from '@/design/field';
import { MoneyField } from '@/design/money-field';
import { Notice } from '@/design/notice';
import { CategoryTile, ColorDot } from '@/design/swatches';
import { useToast } from '@/design/toast';
import { PaymentMethodDialog } from '@/features/cards/payment-method-dialog';
import { CategoryDialog } from '@/features/settings/category-dialog';
import { useFormat } from '@/i18n/use-format';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useMoneyChange } from '@/lib/use-money-change';
import { useSetup } from '@/lib/use-setup';
import { validate } from '@/lib/validate';
import {
  type Draft,
  type DraftStart,
  decideMonth,
  startDraft,
  toCreateInput,
  toUpdateInput,
} from './draft';
import { MonthSelect } from './month-select';
import { RepeatFields } from './repeat-fields';

const DIRECTIONS = [
  { value: 'expense', label: 'expense', icon: faArrowUp },
  { value: 'income', label: 'income', icon: faArrowDown },
] as const;

/** What a change of month may come from. */
const DECIDES_MONTH = ['date', 'paymentMethodId', 'repeat', 'startAt'] as const;

export function EntryForm({
  entry,
  start,
  onDone,
  onAnother,
}: {
  /** The entry being changed, or null for a new one. */
  entry: Entry | null;
  start: DraftStart;
  onDone: () => void;
  /** Saved, and the person has one more to add. */
  onAnother: (like: Draft) => void;
}) {
  const t = useTranslations('entry');
  const common = useTranslations('common');
  const format = useFormat();
  const { categories, paymentMethods, methodById } = useSetup();
  const [draft, setDraft] = useState(() => {
    const first = startDraft(start, entry);
    const card = methodById.get(first.paymentMethodId ?? '');
    const month = decideMonth(first, card, entry ? null : start.month);
    // One that sits away from its date was put there by the person.
    return entry ? { ...first, monthIsChosen: month !== entry.month } : { ...first, month };
  });
  const [asking, setAsking] = useState<'scope' | 'delete' | null>(null);
  const [adding, setAdding] = useState<'category' | 'method' | null>(null);
  const refresh = useMoneyChange();
  const toast = useToast();

  // Its date is of the purchase, months before: it says nothing about where this one falls.
  const isInstallment = entry?.repeat.kind === 'installments';
  const method = methodById.get(draft.paymentMethodId ?? '');
  const change = (changes: Partial<Draft>) =>
    setDraft((current) => {
      const next = { ...current, ...changes };
      if ('month' in changes) next.monthIsChosen = true;
      // A new date is a new reason to guess.
      if ('date' in changes) next.monthIsChosen = false;
      if (DECIDES_MONTH.some((field) => field in changes) && !isInstallment) {
        const card = methodById.get(next.paymentMethodId ?? '');
        next.month = decideMonth(next, card, entry ? null : start.month);
      }
      // The start may have moved past the end chosen before.
      if (next.until && next.until < next.month) next.until = next.month;
      return next;
    });

  const isIncome = draft.direction === 'income';
  const repeats = entry !== null && entry.repeat.kind !== 'once';
  const onlyThis = t(entry?.repeat.kind === 'yearly' ? 'onlyThisYear' : 'onlyThisMonth');

  const category = categories.find(({ id }) => id === draft.categoryId);
  const finish = async (message: string, another = false) => {
    await refresh();
    toast(message);
    if (another) onAnother(draft);
    else onDone();
  };
  const save = useAction(async (scope: EntryScope, another?: boolean) => {
    // With no name of its own, it goes by the name of its category.
    const named = { ...draft, description: draft.description.trim() || (category?.name ?? '') };
    if (entry) {
      await api.put(
        `/entries/${entry.id}`,
        validate(updateEntrySchema, toUpdateInput(named, entry, scope)),
      );
      return finish(t('updated'));
    }
    await api.post('/entries', validate(createEntrySchema, toCreateInput(named)));
    if (draft.month === start.month) {
      return finish(t(isIncome ? 'incomeAdded' : 'expenseAdded'), another);
    }
    // It will not show up on the screen behind: say where it went.
    const month = format.month(draft.month);
    return finish(t(isIncome ? 'incomeAddedTo' : 'expenseAddedTo', { month }), another);
  });
  const remove = useAction(async (scope: EntryScope) => {
    await api.delete(`/entries/${entry?.id}?scope=${scope}`);
    return finish(t('deleted'));
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (repeats && changesTheSeries(entry, draft)) setAsking('scope');
    else void save.run('this');
  };

  const choices = categories.filter(
    ({ id, direction, archived }) =>
      direction === draft.direction && (!archived || id === draft.categoryId),
  );
  const methods = paymentMethods.filter(
    ({ id, archived, kind }) =>
      id === draft.paymentMethodId || (!archived && !(isIncome && kind === 'credit_card')),
  );
  const changeDirection = (direction: Direction) =>
    change({
      direction,
      categoryId: null,
      // Money does not arrive by credit card.
      ...(method?.kind === 'credit_card' && { paymentMethodId: null }),
    });

  return (
    <>
      <Form
        onSubmit={submit}
        validationErrors={save.fields}
        validationBehavior="aria"
        className="flex flex-col gap-6"
      >
        {!repeats && (
          <Segmented
            label={t('kind')}
            hideLabel
            options={DIRECTIONS.map(({ value, label, icon }) => ({ value, icon, label: t(label) }))}
            value={draft.direction}
            onChange={changeDirection}
          />
        )}
        <MoneyField
          big
          autoFocus
          label={t(
            draft.repeat === 'installments' && draft.amountIs === 'total'
              ? 'totalAmount'
              : 'amount',
          )}
          name="amount"
          value={draft.amount}
          onChange={(amount) => change({ amount })}
        />
        <Field
          label={t('description')}
          name="description"
          value={draft.description}
          onChange={(description) => change({ description })}
          placeholder={category?.name ?? t(isIncome ? 'incomeExample' : 'expenseExample')}
          autoComplete="off"
        />
        {!repeats && <RepeatFields draft={draft} onChange={change} />}
        <ChoiceChips
          label={t('category')}
          value={draft.categoryId}
          onChange={(categoryId) => change({ categoryId })}
          options={choices.map(({ id, name, icon, color }) => ({
            value: id,
            label: name,
            adornment: <CategoryTile icon={icon} color={color} size="small" />,
          }))}
        >
          <Button size="small" look="quiet" icon={faPlus} onPress={() => setAdding('category')}>
            {t('newCategory')}
          </Button>
        </ChoiceChips>
        <ChoiceChips
          label={t(isIncome ? 'howItArrived' : 'howYouPay')}
          value={draft.paymentMethodId}
          onChange={(paymentMethodId) => change({ paymentMethodId })}
          options={methods.map(({ id, name, color }) => ({
            value: id,
            label: name,
            adornment: <ColorDot color={color} className="mx-1.5 size-4" />,
          }))}
        >
          <Button size="small" look="quiet" icon={faPlus} onPress={() => setAdding('method')}>
            {t('newMethod')}
          </Button>
        </ChoiceChips>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            type="date"
            label={t(method?.kind === 'credit_card' ? 'purchaseDay' : 'day')}
            name="date"
            value={draft.date}
            onChange={(date) => change({ date })}
            hint={common('optional')}
          />
          <MonthSelect
            label={t(method?.kind === 'credit_card' ? 'onBillOf' : 'countsIn')}
            name="month"
            value={draft.month}
            onChange={(month) => change({ month })}
          />
        </div>
        <Field
          long
          label={t('note')}
          name="note"
          value={draft.note}
          onChange={(note) => change({ note })}
          hint={common('optional')}
        />
        <Switch isSelected={draft.paid} onChange={(paid) => change({ paid })}>
          {t(paidLabel(isIncome, repeats || draft.repeat !== 'once'))}
        </Switch>
        {save.error && !asking && <Notice tone="problem">{save.error.message}</Notice>}
        {!entry && (
          <Button look="secondary" isDisabled={save.pending} onPress={() => save.run('this', true)}>
            {t('saveAndAdd')}
          </Button>
        )}
        <div className="sticky bottom-[calc(var(--dialog-end)*-1)] z-10 -mx-6 mb-[calc(var(--dialog-end)*-1)] flex gap-3 bg-paper px-6 pt-3 pb-(--dialog-end)">
          {entry && (
            <Button look="danger" icon={faTrash} onPress={() => setAsking('delete')}>
              {common('delete')}
            </Button>
          )}
          <Button type="submit" size="large" isPending={save.pending} className="flex-1">
            {common('save')}
          </Button>
        </div>
      </Form>

      {repeats && (
        <Confirmation
          title={t('scopeTitle')}
          isOpen={asking === 'scope'}
          onClose={() => setAsking(null)}
          error={save.error?.message}
          actions={[
            {
              label: onlyThis,
              look: 'secondary',
              pending: save.pending,
              onPress: () => save.run('this'),
            },
            {
              label: t('following'),
              look: 'primary',
              pending: save.pending,
              onPress: () => save.run('following'),
            },
          ]}
        >
          {t('scopeText', { name: entry.description })}
        </Confirmation>
      )}
      <Confirmation
        title={t('deleteTitle')}
        isOpen={asking === 'delete'}
        onClose={() => setAsking(null)}
        error={remove.error?.message}
        actions={
          repeats
            ? [
                { label: onlyThis, pending: remove.pending, onPress: () => remove.run('this') },
                {
                  label: t('following'),
                  pending: remove.pending,
                  onPress: () => remove.run('following'),
                },
              ]
            : [
                {
                  label: common('delete'),
                  pending: remove.pending,
                  onPress: () => remove.run('this'),
                },
              ]
        }
      >
        {t('deleteText', {
          name: entry?.description ?? '',
          month: format.month(entry?.month ?? draft.month),
        })}
        {repeats && ` ${t('paidStay')}`}
      </Confirmation>

      <CategoryDialog
        isOpen={adding === 'category'}
        category={null}
        direction={draft.direction}
        onClose={() => setAdding(null)}
        onSaved={(categoryId) => change({ categoryId })}
      />
      <PaymentMethodDialog
        isOpen={adding === 'method'}
        method={null}
        onClose={() => setAdding(null)}
        onSaved={(paymentMethodId) => change({ paymentMethodId })}
      />
    </>
  );
}

function paidLabel(isIncome: boolean, repeats: boolean) {
  if (repeats) return isIncome ? 'thisReceived' : 'thisPaid';
  return isIncome ? 'alreadyReceived' : 'alreadyPaid';
}

/** Paying one month says nothing about the others; the rest of the fields may. */
function changesTheSeries(entry: Entry, draft: Draft): boolean {
  // Each time of a bill like this has its own value.
  const amountIsShared = !('variable' in entry.repeat && entry.repeat.variable);
  return (
    (amountIsShared && draft.amount !== entry.amount) ||
    draft.description !== entry.description ||
    draft.categoryId !== entry.categoryId ||
    draft.paymentMethodId !== entry.paymentMethodId ||
    draft.note !== entry.note ||
    // Another day is a new due day; another month only moves this one.
    (draft.date !== (entry.date ?? '') && draft.month === entry.month)
  );
}
