'use client';

import type { Color } from '@hestia/contracts';
import type { Cents } from '@hestia/money';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { colorValue } from '@/design/swatches';
import { useFormat } from '@/i18n/use-format';

const RINGS = [150, 112, 74, 36];

/** A card in the house's own style: its color, and the arches of the hearth. */
export function CreditCard({
  name,
  color,
  dueDay,
  bill,
  isPaid,
  className,
}: {
  name: string;
  color: Color;
  dueDay: number;
  bill?: Cents;
  isPaid?: boolean;
  className?: string;
}) {
  const t = useTranslations('cards');
  const format = useFormat();
  const isDark = color === 'grape' || color === 'slate' || color === 'clay';
  return (
    <div
      className={clsx(
        'relative isolate flex aspect-[1.586] flex-col justify-between overflow-hidden rounded-[1.4rem] p-5',
        isDark ? 'text-white' : 'text-coal',
        className,
      )}
      style={{ background: colorValue(color) }}
    >
      <svg
        viewBox="0 0 320 202"
        aria-hidden
        className="absolute inset-0 -z-10 size-full"
        preserveAspectRatio="xMaxYMax slice"
      >
        {RINGS.map((radius, step) => (
          <path
            key={radius}
            d={`M${230 - radius} 202V${170 - step * 4}a${radius} ${radius} 0 0 1 ${radius * 2} 0V202Z`}
            fill={step % 2 ? 'white' : 'black'}
            opacity={0.09}
          />
        ))}
      </svg>
      <p className="truncate font-bold font-display text-xl">{name}</p>
      <div className="flex items-end justify-between gap-3">
        {bill !== undefined && (
          <p>
            <span className="block text-sm">{t(isPaid ? 'billPaid' : 'bill')}</span>
            <span className="font-display font-extrabold text-2xl">{format.money(bill)}</span>
          </p>
        )}
        <p className="ml-auto whitespace-nowrap font-medium text-sm">
          {t('dueDay', { day: dueDay })}
        </p>
      </div>
    </div>
  );
}
