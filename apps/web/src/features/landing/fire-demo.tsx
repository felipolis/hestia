'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Label, Slider, SliderThumb, SliderTrack } from 'react-aria-components';
import { readFire } from '@/features/month/fire';
import { HeatWaves } from '@/features/month/hearth';
import { useFormat } from '@/i18n/use-format';

const INCOME = 500_000;
const STEP = 10_000;

/** The visitor spends, and the fire answers. */
export function FireDemo() {
  const t = useTranslations();
  const format = useFormat();
  const [expense, setExpense] = useState(290_000);
  const left = INCOME - expense;
  const fire = readFire({
    month: '2026-12',
    income: INCOME,
    expense,
    paidIncome: INCOME,
    paidExpense: 0,
    result: left,
    expectedBalance: left,
    currentBalance: INCOME,
  });
  return (
    <div className="overflow-hidden rounded-[2rem] bg-night text-moonlight">
      <HeatWaves fire={fire} className="mx-auto mt-8 h-64 w-full max-w-md sm:h-80" />
      <div className="bg-plum p-6 sm:p-8">
        <p className="mb-5 min-h-14 font-display font-semibold text-xl" aria-live="polite">
          {t(`fire.${fire.message}`)}
        </p>
        <Slider
          value={expense}
          onChange={setExpense}
          minValue={0}
          maxValue={600_000}
          step={STEP}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <Label className="font-medium">
              {t('landing.spending', {
                income: format.money(INCOME),
                expense: format.money(expense),
              })}
            </Label>
            <span className="font-bold font-display text-2xl">
              {t(left >= 0 ? 'landing.left' : 'landing.short', {
                amount: format.money(Math.abs(left)),
              })}
            </span>
          </div>
          <SliderTrack className="relative h-12 w-full cursor-pointer">
            {({ state }) => (
              <>
                <span className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full bg-night" />
                <span
                  className="absolute left-0 top-1/2 h-3 -translate-y-1/2 rounded-full bg-ember"
                  style={{ width: `${state.getThumbPercent(0) * 100}%` }}
                />
                <SliderThumb className="focus-ring top-1/2 h-11 w-10 rounded-arch border-4 border-plum bg-honey data-[dragging]:bg-butter" />
              </>
            )}
          </SliderTrack>
        </Slider>
      </div>
    </div>
  );
}
