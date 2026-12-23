import {
  faCircleCheck,
  faCircleInfo,
  faTriangleExclamation,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import clsx from 'clsx';
import type { ReactNode } from 'react';

const tones = {
  problem: { icon: faTriangleExclamation, className: 'bg-ember text-coal', role: 'alert' },
  good: { icon: faCircleCheck, className: 'bg-mint text-coal', role: 'status' },
  tip: { icon: faCircleInfo, className: 'bg-butter text-coal', role: undefined },
} as const;

export function Notice({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  const { icon, className, role } = tones[tone];
  return (
    <div
      role={role}
      className={clsx('flex gap-3 rounded-control px-4 py-3 font-medium text-[0.95rem]', className)}
    >
      <FontAwesomeIcon icon={icon} className="mt-1" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
