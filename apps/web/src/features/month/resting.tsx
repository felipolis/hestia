'use client';

import { faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import type { Entry } from '@hestia/contracts';
import type { Month } from '@hestia/money';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { Button } from 'react-aria-components';
import { CategoryTile } from '@/design/swatches';
import { useEntryDialog } from '@/features/entry-form/entry-dialog';
import type { Format } from '@/i18n/format';
import { useFormat } from '@/i18n/use-format';
import { usePreference } from '@/lib/use-preference';
import { useSetup } from '@/lib/use-setup';

/** The name is enough, except for the same month of the next year. */
function returnMonth(entry: Entry, month: Month, format: Format): string {
  const isSameName = entry.month.slice(5) === month.slice(5);
  return isSameName ? format.month(entry.month) : format.monthName(entry.month);
}

interface RestingProps {
  /** The month on the screen. */
  month: Month;
  entries: Entry[];
}

/** What comes back every year, waiting for its month: there to be remembered, never added up. */
export function RestingRows({ month, entries }: RestingProps) {
  const t = useTranslations();
  const format = useFormat();
  const { categoryById } = useSetup();
  const { edit } = useEntryDialog();
  return (
    <ul className="divide-y-2 divide-sunken pb-1.5">
      {entries.map((entry) => {
        const category = categoryById.get(entry.categoryId ?? '');
        return (
          <li
            key={entry.id}
            className="relative flex items-center gap-2.5 py-1.5 pr-4 pl-4 has-[button[data-hovered]]:bg-sunken/60"
          >
            <Button
              aria-label={t('common.edit', { name: entry.description })}
              onPress={() => edit(entry)}
              className="focus-ring absolute inset-0 rounded-xl -outline-offset-3!"
            />
            <span className="opacity-55 grayscale-50">
              <CategoryTile icon={category?.icon ?? 'receipt'} color={category?.color ?? 'slate'} />
            </span>
            <div className="min-w-0 flex-1 text-soft">
              <p className="truncate font-semibold">{entry.description}</p>
              <p className="truncate text-sm">
                {t('month.returnsIn', { month: returnMonth(entry, month, format) })}
              </p>
            </div>
            <p className="font-display font-semibold text-soft">{format.money(entry.amount)}</p>
          </li>
        );
      })}
    </ul>
  );
}

/** The resting ones behind a line that opens and closes, for whoever has many. */
export function RestingFold({ month, entries }: RestingProps) {
  const t = useTranslations('month');
  const format = useFormat();
  const [state, setState] = usePreference('resting', ['open', 'closed'], 'open');
  const id = useId();
  const [next] = entries;
  if (!next) return null;
  const isOpen = state === 'open';
  return (
    <>
      <Button
        aria-expanded={isOpen}
        aria-controls={id}
        onPress={() => setState(isOpen ? 'closed' : 'open')}
        className="focus-ring flex min-h-11 w-full items-center justify-between gap-3 px-4 text-left text-sm text-soft -outline-offset-3! data-[hovered]:text-ink"
      >
        <span className="truncate">
          {t('waiting', {
            count: entries.length,
            name: next.description,
            month: returnMonth(next, month, format),
          })}
        </span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className={clsx('text-xs transition-transform', isOpen && 'rotate-180')}
        />
      </Button>
      <div id={id} hidden={!isOpen}>
        <RestingRows month={month} entries={entries} />
      </div>
    </>
  );
}
