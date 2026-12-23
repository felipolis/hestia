import type { MonthBalance } from '@hestia/money';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button as AriaButton } from 'react-aria-components';
import { Mascot } from '@/design/brand';
import { Money } from '@/design/money';
import { type Fire, readFire } from './fire';

/** The waves of heat around the hearth, from the outer one in. */
const WAVES = ['#ff9ebb', '#ff7a5c', '#ff9a3d', '#ffb52e', '#fff0b8'];
const WIDTH = 440;
const HEIGHT = 330;

function archPath(step: number): string {
  const radius = WIDTH / 2 - step * 34;
  const [left, right] = [WIDTH / 2 - radius, WIDTH / 2 + radius];
  const shoulder = HEIGHT - 110 + step * 22;
  return `M${left} ${HEIGHT}V${shoulder}a${radius} ${radius} 0 0 1 ${radius * 2} 0V${HEIGHT}H${right}Z`;
}

/** Five arches light up from the inside out: each one is a fifth of the month still in hand. */
export function HeatWaves({ fire, className }: { fire: Fire; className?: string }) {
  const lit = Math.ceil(fire.strength * WAVES.length);
  return (
    <div className={clsx('relative flex items-end justify-center', className)}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden
        preserveAspectRatio="xMidYMax meet"
        className="absolute inset-0 h-full w-full"
      >
        {WAVES.map((color, step) => {
          const isLit = step >= WAVES.length - lit;
          return (
            <path
              key={color}
              d={archPath(step)}
              className="transition-[fill] duration-700"
              style={{
                fill: isLit
                  ? color
                  : `color-mix(in oklab, var(--color-plum) ${100 - step * 16}%, var(--color-night))`,
                transitionDelay: `${(WAVES.length - step) * 90}ms`,
              }}
            />
          );
        })}
      </svg>
      <Mascot
        mood={fire.mood}
        priority
        className="relative h-[72%] w-auto origin-bottom motion-safe:animate-breathe"
      />
    </div>
  );
}

/** The top of the month: how much is left, and how strong the fire burns with it. */
export function Hearth({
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
  const fire = readFire(balance, isPast);
  const carried = balance.expectedBalance - balance.result;
  return (
    <section
      aria-label={t('month.balance')}
      className="grid grid-cols-1 overflow-hidden rounded-[2rem] bg-night text-moonlight md:grid-cols-[minmax(0,1fr)_min(40%,26rem)]"
    >
      <div className="flex flex-col gap-6 px-5 pt-5 pb-6 sm:p-7 lg:p-8">
        {picker}
        <div>
          <p className="font-medium text-dusk">
            {t(isPast ? 'month.closedWith' : 'month.shouldBeLeft')}
          </p>
          <p
            className={clsx(
              'font-display font-extrabold text-[clamp(2.75rem,1.6rem+3.4vw,4.75rem)] leading-none tracking-tight',
              balance.expectedBalance < 0 && 'text-[#ff8f75]',
            )}
          >
            <Money cents={balance.expectedBalance} />
          </p>
          <p className="mt-3 max-w-md font-medium text-butter text-lg">
            {t(`fire.${fire.message}`)}
          </p>
        </div>
        <dl className="mt-auto flex flex-wrap gap-x-10 gap-y-4">
          <div>
            <dt className="text-dusk text-sm">
              {t(isPast ? 'month.settledThen' : 'month.inAccount')}
            </dt>
            <dd className="font-bold font-display text-2xl">
              <Money cents={balance.currentBalance} />
            </dd>
            {onAdjust && (
              <dd>
                <AriaButton
                  onPress={onAdjust}
                  className="focus-ring -mx-2 min-h-8 rounded-lg px-2 text-butter text-sm underline underline-offset-4"
                >
                  {t('month.doesNotMatch')}
                </AriaButton>
              </dd>
            )}
          </div>
          <div>
            <dt className="text-dusk text-sm">{t('month.fromBefore')}</dt>
            <dd className="font-bold font-display text-2xl">
              <Money cents={carried} />
            </dd>
          </div>
        </dl>
      </div>
      <HeatWaves fire={fire} className="h-60 sm:h-72 md:h-full md:min-h-80" />
    </section>
  );
}
