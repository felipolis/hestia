'use client';

import { faCaretDown, faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FORECAST_MONTHS } from '@hestia/contracts';
import { addMonths, type Month, monthOf, monthRange, today } from '@hestia/money';
import clsx from 'clsx';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button as AriaButton, Dialog, DialogTrigger, Popover } from 'react-aria-components';
import { IconButton } from '@/design/button';
import { capitalize } from '@/i18n/format';
import { useFormat } from '@/i18n/use-format';

const arrowClass =
  'focus-ring grid size-11 shrink-0 place-items-center rounded-full bg-plum text-moonlight transition-colors hover:bg-[#5e2a65]';

function Arrow({ month, isNext }: { month: Month; isNext?: boolean }) {
  const t = useTranslations('month');
  const format = useFormat();
  if (month > addMonths(monthOf(today()), FORECAST_MONTHS)) return null;
  return (
    <Link
      href={`/month/${month}`}
      aria-label={t(isNext ? 'next' : 'previous', { month: format.month(month) })}
      className={arrowClass}
    >
      <FontAwesomeIcon icon={isNext ? faChevronRight : faChevronLeft} />
    </Link>
  );
}

export function MonthPicker({ month }: { month: Month }) {
  const t = useTranslations('month');
  const format = useFormat();
  const current = monthOf(today());
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
      <div className="flex w-full items-center justify-between sm:w-auto sm:gap-2">
        <Arrow month={addMonths(month, -1)} />
        <DialogTrigger>
          <AriaButton className="focus-ring flex min-h-11 items-center gap-2 rounded-full px-2 sm:gap-2.5 sm:px-3 transition-colors data-[hovered]:bg-plum">
            <h1 className="font-extrabold whitespace-nowrap text-2xl tracking-tight min-[380px]:text-3xl sm:text-4xl">
              {capitalize(format.monthName(month))}
              <span className="ml-1.5 font-semibold text-base text-dusk sm:ml-2 sm:text-2xl">
                {month.slice(0, 4)}
              </span>
            </h1>
            <FontAwesomeIcon icon={faCaretDown} className="text-dusk" />
          </AriaButton>
          <Popover
            placement="bottom start"
            className="w-80 rounded-card border-2 border-line bg-surface p-4 text-ink shadow-float data-[entering]:animate-fade"
          >
            <Dialog aria-label={t('choose')} className="outline-none">
              {({ close }) => <YearGrid month={month} current={current} onChoose={close} />}
            </Dialog>
          </Popover>
        </DialogTrigger>
        <Arrow month={addMonths(month, 1)} isNext />
      </div>
      {month !== current && (
        <Link
          href={`/month/${current}`}
          className="focus-ring grid min-h-11 place-items-center rounded-full bg-butter px-4 font-display font-semibold text-coal text-sm"
        >
          {t('today')}
        </Link>
      )}
    </div>
  );
}

function YearGrid({
  month,
  current,
  onChoose,
}: {
  month: Month;
  current: Month;
  onChoose: () => void;
}) {
  const t = useTranslations('month');
  const format = useFormat();
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const last = addMonths(current, FORECAST_MONTHS);
  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <IconButton
          icon={faChevronLeft}
          label={t('previousYear')}
          isDisabled={year <= 2000}
          onPress={() => setYear(year - 1)}
        />
        <span className="font-bold font-display text-xl">{year}</span>
        <IconButton
          icon={faChevronRight}
          label={t('nextYear')}
          isDisabled={`${year}-12` >= last}
          onPress={() => setYear(year + 1)}
        />
      </div>
      <ul className="grid grid-cols-4 gap-1.5">
        {monthRange(`${year}-01`, `${year}-12`).map((option) => (
          <li key={option}>
            {option > last ? (
              <span className="grid min-h-12 place-items-center text-soft/50">
                {format.shortMonth(option)}
              </span>
            ) : (
              <Link
                href={`/month/${option}`}
                onClick={onChoose}
                aria-label={format.month(option)}
                aria-current={option === month ? 'page' : undefined}
                className={clsx(
                  'focus-ring grid min-h-12 place-items-center rounded-xl font-semibold transition-colors',
                  option === month ? 'bg-ember text-coal' : 'hover:bg-sunken',
                  option === current && option !== month && 'bg-butter text-coal',
                )}
              >
                {format.shortMonth(option)}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
