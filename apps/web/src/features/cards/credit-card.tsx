'use client';

import type { Color } from '@juno/contracts';
import type { Cents } from '@juno/money';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { colorValue } from '@/design/swatches';
import { useFormat } from '@/i18n/use-format';

const RIPPLES = [170, 126, 84, 44];

/** A card in the house's own style: its color, and the ripples of the pond. */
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
        {RIPPLES.map((radius, step) => (
          <ellipse
            key={radius}
            cx={250}
            cy={150}
            rx={radius}
            ry={radius * 0.62}
            fill={step % 2 ? 'white' : 'black'}
            opacity={0.09}
          />
        ))}
      </svg>
      <p className="truncate font-semibold font-display text-xl">{name}</p>
      <div className="flex items-end justify-between gap-3">
        {bill !== undefined && (
          <p>
            <span className="block text-sm">{t(isPaid ? 'billPaid' : 'bill')}</span>
            <span className="font-display font-semibold text-2xl">{format.money(bill)}</span>
          </p>
        )}
        <p className="ml-auto whitespace-nowrap font-medium text-sm">
          {t('dueDay', { day: dueDay })}
        </p>
      </div>
    </div>
  );
}
