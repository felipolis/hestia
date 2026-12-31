'use client';

import { faCircleStop } from '@fortawesome/free-solid-svg-icons';
import type { Category, Series } from '@juno/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { IconButton } from '@/design/button';
import { Confirmation } from '@/design/dialog';
import { CategoryTile, ColorDot } from '@/design/swatches';
import { useToast } from '@/design/toast';
import { useEntryDialog } from '@/features/entry-form/entry-dialog';
import { EmptyState, LoadProblem, ScreenTitle } from '@/features/shell/screen-parts';
import { useFormat } from '@/i18n/use-format';
import { api } from '@/lib/api';
import { queries } from '@/lib/queries';
import { useAction } from '@/lib/use-action';
import { useMoneyChange } from '@/lib/use-money-change';
import { useProblemText } from '@/lib/use-problem-text';
import { useSetup } from '@/lib/use-setup';

const total = (series: Series[], read: (series: Series) => number) =>
  series.reduce((sum, each) => sum + read(each), 0);

export function RepeatsScreen() {
  const t = useTranslations('repeats');
  const format = useFormat();
  const { data, error, refetch } = useQuery(queries.series());
  const [ending, setEnding] = useState<Series | null>(null);
  if (error && !data) return <LoadProblem error={error} onRetry={refetch} />;
  if (!data) return null;

  const alive = data.filter(({ remainingCount }) => remainingCount > 0);
  const pick = (kind: Series['kind'], direction: Series['direction']) =>
    alive.filter((each) => each.kind === kind && each.direction === direction);
  const installments = alive.filter(({ kind }) => kind === 'installments');
  return (
    <>
      <ScreenTitle>{t('title')}</ScreenTitle>
      {alive.length === 0 && (
        <EmptyState mood="sleeping" title={t('emptyTitle')}>
          {t('emptyText')}
        </EmptyState>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Recurring
          title={t('expenseMonthly')}
          each="perMonth"
          series={pick('monthly', 'expense')}
          onEnd={setEnding}
        />
        {installments.length > 0 && (
          <Panel
            title={t('installments')}
            figure={t('remaining', {
              amount: format.money(total(installments, (each) => each.remainingAmount)),
            })}
          >
            {installments.map((series) => (
              <SeriesRow key={series.id} series={series} onEnd={() => setEnding(series)}>
                <InstallmentProgress series={series} />
              </SeriesRow>
            ))}
          </Panel>
        )}
        <Recurring
          title={t('expenseYearly')}
          each="perYear"
          series={pick('yearly', 'expense')}
          onEnd={setEnding}
        />
        <Recurring
          title={t('incomeMonthly')}
          each="perMonth"
          series={pick('monthly', 'income')}
          onEnd={setEnding}
        />
        <Recurring
          title={t('incomeYearly')}
          each="perYear"
          series={pick('yearly', 'income')}
          onEnd={setEnding}
        />
      </div>
      {ending && <EndDialog series={ending} onClose={() => setEnding(null)} />}
    </>
  );
}

function Recurring({
  title,
  each,
  series,
  onEnd,
}: {
  title: string;
  each: 'perMonth' | 'perYear';
  series: Series[];
  onEnd: (series: Series) => void;
}) {
  const t = useTranslations('repeats');
  const format = useFormat();
  if (series.length === 0) return null;
  return (
    <Panel
      title={title}
      figure={t(each, { amount: format.money(total(series, ({ amount }) => amount)) })}
    >
      {series.map((one) => (
        <SeriesRow key={one.id} series={one} onEnd={() => onEnd(one)}>
          <Terms series={one} />
        </SeriesRow>
      ))}
    </Panel>
  );
}

/** When it comes back, whether the amount changes and until when. */
function Terms({ series: { kind, variable, endMonth, nextMonth } }: { series: Series }) {
  const t = useTranslations('repeats');
  const format = useFormat();
  const parts = [
    kind === 'yearly' && nextMonth && t('returnsIn', { month: format.month(nextMonth) }),
    t(variable ? 'varies' : 'sameAmount'),
    endMonth && t('until', { month: format.month(endMonth) }),
  ];
  return parts.filter(Boolean).join(' · ');
}

function InstallmentProgress({ series }: { series: Series }) {
  const t = useTranslations('repeats');
  const format = useFormat();
  const { installmentCount, remainingCount, endMonth } = series;
  const count = installmentCount ?? remainingCount;
  const done = count - remainingCount;
  return (
    <>
      <span className="my-1.5 block h-2 overflow-hidden rounded-full bg-sunken">
        <span
          className="block h-full rounded-full bg-pond"
          style={{ width: `${(done / count) * 100}%` }}
        />
      </span>
      {t('installmentsLeft', { left: remainingCount, count })}
      {endMonth && ` · ${t('endsIn', { month: format.month(endMonth) })}`}
    </>
  );
}

function Panel({
  title,
  figure,
  children,
}: {
  title: string;
  figure: string;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="overflow-hidden rounded-card bg-surface">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 px-5 pt-5 pb-3">
        <h2 className="font-semibold text-2xl">{title}</h2>
        <p className="font-semibold font-display text-lg">{figure}</p>
      </header>
      <ul className="divide-y-2 divide-sunken">{children}</ul>
    </section>
  );
}

/** Opens the next time of what repeats, where the person changes it and the ones after. */
function useOpenNext() {
  const client = useQueryClient();
  const describe = useProblemText();
  const { edit } = useEntryDialog();
  const toast = useToast();
  return async ({ nextMonth, nextEntryId }: Series) => {
    try {
      const { entries } = await client.fetchQuery(queries.month(nextMonth ?? ''));
      const next = entries.find(({ id }) => id === nextEntryId);
      if (next) edit(next);
    } catch (error) {
      toast(describe(error), true);
    }
  };
}

function SeriesRow({
  series,
  onEnd,
  children,
}: {
  series: Series;
  onEnd: () => void;
  children: ReactNode;
}) {
  const t = useTranslations();
  const format = useFormat();
  const { categoryById, methodById } = useSetup();
  const openNext = useOpenNext();
  const category: Category | undefined = categoryById.get(series.categoryId ?? '');
  const method = methodById.get(series.paymentMethodId ?? '');
  return (
    <li className="flex items-center gap-3 py-3 pr-2 pl-4">
      <CategoryTile icon={category?.icon ?? 'receipt'} color={category?.color ?? 'slate'} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2">
          <AriaButton
            aria-label={t('common.edit', { name: series.description })}
            onPress={() => openNext(series)}
            className="focus-ring truncate rounded-md font-semibold underline-offset-4 data-[hovered]:underline"
          >
            {series.description}
          </AriaButton>
          {method && <ColorDot color={method.color} className="size-2.5" />}
        </p>
        <div className="text-sm text-soft">{children}</div>
      </div>
      <p className="font-semibold font-display text-lg">{format.money(series.amount)}</p>
      <IconButton
        icon={faCircleStop}
        label={t('repeats.end', { name: series.description })}
        onPress={onEnd}
      />
    </li>
  );
}

function EndDialog({ series, onClose }: { series: Series; onClose: () => void }) {
  const t = useTranslations('repeats');
  const format = useFormat();
  const refresh = useMoneyChange();
  const toast = useToast();
  const end = useAction(async () => {
    await api.delete(`/entries/${series.nextEntryId}?scope=following`);
    await refresh();
    toast(t('ended'));
    onClose();
  });
  return (
    <Confirmation
      title={t('endTitle', { name: series.description })}
      isOpen
      onClose={onClose}
      error={end.error?.message}
      actions={[{ label: t('endAction'), pending: end.pending, onPress: () => end.run() }]}
    >
      {t('endText', { month: format.month(series.nextMonth ?? series.startMonth) })}
    </Confirmation>
  );
}
