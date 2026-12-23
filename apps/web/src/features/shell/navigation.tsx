'use client';

import {
  faBinoculars,
  faCreditCard,
  faFire,
  faPlus,
  faRepeat,
  faSliders,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import clsx from 'clsx';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button as AriaButton } from 'react-aria-components';
import { Logo } from '@/design/brand';
import { Button } from '@/design/button';
import { useEntryDialog } from '@/features/entry-form/entry-dialog';

const PLACES = [
  { href: '/month', name: 'month', icon: faFire },
  { href: '/forecast', name: 'forecast', icon: faBinoculars },
  { href: '/repeats', name: 'repeats', icon: faRepeat },
  { href: '/cards', name: 'cards', icon: faCreditCard },
  { href: '/settings', name: 'settings', icon: faSliders },
] as const;

function useShownMonth(): string | undefined {
  const { month } = useParams<{ month?: string }>();
  return month;
}

/** The side bar of larger screens. */
export function SideBar() {
  const t = useTranslations('navigation');
  const pathname = usePathname();
  const { create } = useEntryDialog();
  const month = useShownMonth();
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 px-5 py-7 lg:flex">
      <Link href="/month" className="focus-ring self-start rounded-xl px-3 text-3xl">
        <Logo />
      </Link>
      <Button icon={faPlus} size="large" onPress={() => create({ month })}>
        {t('add')}
      </Button>
      <nav aria-label={t('main')}>
        <ul className="flex flex-col gap-1">
          {PLACES.map(({ href, name, icon }) => {
            const isHere = pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isHere ? 'page' : undefined}
                  className={clsx(
                    'focus-ring flex min-h-12 items-center gap-3.5 rounded-control px-4 font-display font-semibold text-lg transition-colors',
                    isHere ? 'bg-surface text-ink shadow-lift' : 'text-soft hover:text-ink',
                  )}
                >
                  <FontAwesomeIcon
                    icon={icon}
                    className={clsx('w-5! text-base', isHere && 'text-ember')}
                  />
                  {t(name)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}

/** The bar at the thumb's reach on phones and tablets, with the button to add above it. */
export function BottomBar() {
  const t = useTranslations('navigation');
  const pathname = usePathname();
  const { create } = useEntryDialog();
  const month = useShownMonth();
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 lg:hidden">
      <AriaButton
        aria-label={t('add')}
        onPress={() => create({ month })}
        className="focus-ring absolute right-4 bottom-full mb-4 grid h-17 w-15 place-items-center rounded-arch bg-ember pt-1 text-2xl text-coal shadow-[0_4px_0_#c23a1c,0_14px_28px_-8px_rgb(46_15_51/0.5)] transition-transform data-[pressed]:translate-y-1"
      >
        <FontAwesomeIcon icon={faPlus} />
      </AriaButton>
      <nav
        aria-label={t('main')}
        className="border-line border-t-2 bg-surface px-2 pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5">
          {PLACES.map(({ href, name, icon }) => {
            const isHere = pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isHere ? 'page' : undefined}
                  className={clsx(
                    'focus-ring flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl font-semibold text-[0.7rem]',
                    isHere ? 'text-ink' : 'text-soft',
                  )}
                >
                  <span
                    className={clsx(
                      'grid h-7 w-12 place-items-center rounded-full text-base transition-colors',
                      isHere && 'bg-ember text-coal',
                    )}
                  >
                    <FontAwesomeIcon icon={icon} />
                  </span>
                  {t(name)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
