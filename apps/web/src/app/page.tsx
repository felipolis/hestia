import {
  faDownload,
  faFingerprint,
  faLinkSlash,
  faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Logo, Mascot } from '@/design/brand';
import { buttonClass } from '@/design/button-class';
import { CreditCard } from '@/features/cards/credit-card';
import { FireDemo } from '@/features/landing/fire-demo';
import { MonthDemo } from '@/features/landing/month-demo';
import { LanguageSwitch } from '@/features/shell/language-switch';
import { hasSession } from '@/lib/server-api';

const PROTECTIONS = [
  { icon: faLinkSlash, title: 'noBankTitle', text: 'noBankText' },
  { icon: faFingerprint, title: 'passkeyTitle', text: 'passkeyText' },
  { icon: faShieldHalved, title: 'wallTitle', text: 'wallText' },
  { icon: faDownload, title: 'dataTitle', text: 'dataText' },
] as const;

function Section({
  title,
  text,
  children,
  isReversed,
}: {
  title: string;
  text: string;
  children: ReactNode;
  isReversed?: boolean;
}) {
  return (
    <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:py-24">
      <div className={isReversed ? 'lg:order-2' : undefined}>
        <h2 className="font-extrabold text-4xl tracking-tight sm:text-6xl">{title}</h2>
        <p className="mt-5 max-w-lg text-lg text-soft sm:text-xl">{text}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default async function LandingPage() {
  const t = await getTranslations('landing');
  const pages = await getTranslations('pages');
  const navigation = await getTranslations('navigation');
  return (
    <>
      <header className="bg-night text-moonlight">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Logo className="text-2xl sm:text-3xl" />
          <div className="flex items-center gap-1 sm:gap-3">
            <LanguageSwitch
              isSignedIn={await hasSession()}
              className="text-dusk hover:text-moonlight"
            />
            <Link
              href="/sign-in"
              className="focus-ring grid min-h-11 place-items-center whitespace-nowrap rounded-full bg-plum px-5 font-display font-semibold transition-colors hover:bg-[#5e2a65]"
            >
              {t('enter')}
            </Link>
          </div>
        </div>
      </header>
      <main>
        <section className="overflow-hidden bg-night text-moonlight">
          <div className="mx-auto max-w-4xl px-5 pt-10 text-center sm:pt-16">
            <h1 className="font-extrabold text-[clamp(3rem,1.5rem+7vw,6.5rem)] leading-[0.95] tracking-tight">
              {t('title')}
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-dusk text-lg sm:text-xl">{t('text')}</p>
            <Link href="/sign-up" className={`${buttonClass('primary', 'large')} mt-8`}>
              {t('start')}
            </Link>
          </div>
          <Image
            src="/art/living-room.webp"
            alt={t('roomAlt')}
            width={1920}
            height={1080}
            priority
            sizes="100vw"
            className="mt-4 aspect-square w-full object-cover object-[50%_100%] sm:aspect-[16/8]"
          />
        </section>

        <Section title={t('fireTitle')} text={t('fireText')}>
          <FireDemo />
        </Section>

        <Section isReversed title={t('monthTitle')} text={t('monthText')}>
          <MonthDemo />
        </Section>

        <Section title={t('cardTitle')} text={t('cardText')}>
          <div className="mx-auto grid max-w-md">
            <CreditCard
              name="Itaú"
              color="honey"
              dueDay={5}
              className="-rotate-6 [grid-area:1/1]"
            />
            <CreditCard
              name="Nubank"
              color="grape"
              dueDay={10}
              bill={153_290}
              className="mt-28 rotate-3 shadow-float [grid-area:1/1]"
            />
          </div>
        </Section>

        <section className="bg-night text-moonlight">
          <div className="mx-auto grid max-w-7xl items-end gap-x-14 px-5 pt-16 sm:px-8 lg:grid-cols-[1fr_auto] lg:pt-24">
            <div className="pb-14 lg:pb-24">
              <h2 className="font-extrabold text-4xl tracking-tight sm:text-6xl">
                {t('doorTitle')}
              </h2>
              <ul className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2">
                {PROTECTIONS.map(({ icon, title, text }) => (
                  <li key={title} className="flex gap-4">
                    <span className="grid h-13 w-12 shrink-0 place-items-center rounded-arch bg-plum pt-1 text-honey text-lg">
                      <FontAwesomeIcon icon={icon} />
                    </span>
                    <div>
                      <h3 className="font-bold text-xl">{t(title)}</h3>
                      <p className="mt-1 text-dusk">{t(text)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mx-auto flex h-80 w-72 items-end justify-center rounded-t-full bg-iris lg:h-112 lg:w-96">
              <Mascot mood="guarding" className="h-[76%] w-auto" />
            </div>
          </div>
        </section>

        <section className="bg-butter text-coal">
          <div className="mx-auto flex max-w-4xl flex-col items-center gap-7 px-5 py-20 text-center lg:py-28">
            <h2 className="font-extrabold text-4xl tracking-tight sm:text-6xl">
              {t('sheetTitle')}
            </h2>
            <p className="max-w-xl text-lg sm:text-xl">{t('sheetText')}</p>
            <Link href="/sign-up" className={buttonClass('primary', 'large')}>
              {t('signUp')}
            </Link>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-soft sm:px-8">
        <Logo className="text-ink text-xl" />
        <nav aria-label={navigation('footer')} className="flex gap-6">
          <Link href="/privacy" className="focus-ring rounded-md hover:text-ink">
            {pages('privacy')}
          </Link>
          <Link href="/terms" className="focus-ring rounded-md hover:text-ink">
            {pages('terms')}
          </Link>
        </nav>
      </footer>
    </>
  );
}
