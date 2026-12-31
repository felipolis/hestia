import type { MonthBalance } from '@juno/money';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Money } from '@/design/money';
import { Pond } from './pond';
import { readPond } from './pond-state';

/** The top of the month: how much is left, and how full the pond is with it. */
export function MonthHero({
  balance,
  picker,
  isPast = false,
  onAdjust,
}: {
  balance: MonthBalance;
  picker: ReactNode;
  isPast?: boolean;
  /** Offers to make the balance match the bank. */
  onAdjust?: (() => void) | undefined;
}) {
  const t = useTranslations();
  const pond = readPond(balance, isPast);
  const carried = balance.expectedBalance - balance.result;
  return (
    <section
      aria-label={t('month.balance')}
      className="grid grid-cols-1 rounded-[2rem] bg-sky-far p-2.5 md:grid-cols-[minmax(0,1fr)_min(44%,29rem)]"
    >
      <div className="flex flex-col gap-6 px-3 pt-3 pb-5 sm:p-5 lg:p-6">
        {picker}
        <div>
          <p className="font-medium text-sky-soft">
            {t(isPast ? 'month.closedWith' : 'month.shouldBeLeft')}
          </p>
          <p
            className={clsx(
              'font-semibold font-display text-[clamp(2.75rem,1.6rem+3.4vw,4.75rem)] leading-none tracking-tight',
              balance.expectedBalance < 0 && 'text-alarm-ink',
            )}
          >
            <Money cents={balance.expectedBalance} />
          </p>
          <p className="mt-3 max-w-md font-medium text-lg">{t(`pond.${pond.message}`)}</p>
        </div>
        <dl className="mt-auto flex flex-wrap gap-x-10 gap-y-4">
          <div>
            <dt className="text-sky-soft text-sm">
              {t(isPast ? 'month.settledThen' : 'month.inAccount')}
            </dt>
            <dd className="font-semibold font-display text-2xl">
              <Money cents={balance.currentBalance} />
            </dd>
            {onAdjust && (
              <dd>
                <AriaButton
                  onPress={onAdjust}
                  className="focus-ring -mx-2 min-h-8 rounded-lg px-2 font-medium text-sm underline underline-offset-4"
                >
                  {t('month.doesNotMatch')}
                </AriaButton>
              </dd>
            )}
          </div>
          <div>
            <dt className="text-sky-soft text-sm">{t('month.fromBefore')}</dt>
            <dd className="font-semibold font-display text-2xl">
              <Money cents={carried} />
            </dd>
          </div>
        </dl>
      </div>
      <Pond state={pond} className="h-60 rounded-[1.5rem] sm:h-72 md:h-full md:min-h-88" />
    </section>
  );
}
