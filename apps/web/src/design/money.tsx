'use client';

import type { Cents } from '@hestia/money';
import { useFormat } from '@/i18n/use-format';

/** An amount with its cents in a smaller size: the eye goes to what matters. */
export function Money({ cents, className }: { cents: Cents; className?: string }) {
  const { whole, cents: fraction } = useFormat().moneyParts(cents);
  return (
    <span className={className}>
      <span className="whitespace-nowrap">
        {whole}
        <span className="text-[0.62em]">{fraction}</span>
      </span>
    </span>
  );
}
