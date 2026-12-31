'use client';

import { faArrowRight, faFileImport, faPlus } from '@fortawesome/free-solid-svg-icons';
import { homeSettingsSchema } from '@juno/contracts';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { GoldenEgg, Logo, MascotEgg, type Mood } from '@/design/brand';
import { Button } from '@/design/button';
import { MoneyField } from '@/design/money-field';
import { Notice } from '@/design/notice';
import { CreditCard } from '@/features/cards/credit-card';
import { PaymentMethodDialog } from '@/features/cards/payment-method-dialog';
import { CurrencyChoice } from '@/features/settings/currency-choice';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useSetup } from '@/lib/use-setup';
import { validate } from '@/lib/validate';

const STEPS: { mood: Mood; color: string }[] = [
  { mood: 'hello', color: 'bg-shell' },
  { mood: 'searching', color: 'bg-sky-far' },
  { mood: 'nesting', color: 'bg-mint' },
];

/** Three questions and the pond is ready. */
export function WelcomeFlow({ name }: { name: string }) {
  const t = useTranslations('welcome');
  const common = useTranslations('common');
  const [step, setStep] = useState(0);
  const [openingBalance, setOpeningBalance] = useState(0);
  const { mood, color } = STEPS[step] ?? { mood: 'hello', color: 'bg-shell' };

  const finish = useAction(async (destination: string) => {
    await api.put('/setup', validate(homeSettingsSchema, { openingBalance }));
    window.location.assign(destination);
  });
  const next = (
    <Button size="large" icon={faArrowRight} onPress={() => setStep(step + 1)}>
      {common('continue')}
    </Button>
  );
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-8">
      <div className="flex items-center justify-between gap-6">
        <Logo className="text-2xl" />
        <p className="flex gap-1.5">
          <span className="sr-only">{t('step', { step: step + 1, count: STEPS.length })}</span>
          {STEPS.map((each, index) => (
            <span key={each.mood} aria-hidden className="h-7 w-5.5">
              {index <= step ? (
                <GoldenEgg className="h-full motion-safe:animate-hatch" />
              ) : (
                <span className="block h-full rounded-egg border-2 border-edge" />
              )}
            </span>
          ))}
        </p>
      </div>
      <div className="my-auto grid items-center gap-8 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-16">
        <div className="order-2 flex flex-col gap-6 md:order-1">
          {step === 0 && (
            <Question title={t('helloTitle', { name })} text={t('helloText')}>
              <MoneyField
                big
                autoFocus
                negative
                label={t('allAccounts')}
                name="openingBalance"
                value={openingBalance}
                onChange={setOpeningBalance}
                hint={t('allAccountsHint')}
              />
              <CurrencyChoice />
              {next}
            </Question>
          )}
          {step === 1 && (
            <Question title={t('cardsTitle')} text={t('cardsText')}>
              <Cards />
              {next}
            </Question>
          )}
          {step === 2 && (
            <Question title={t('readyTitle')} text={t('readyText')}>
              {finish.error && <Notice tone="problem">{finish.error.message}</Notice>}
              <Button size="large" isPending={finish.pending} onPress={() => finish.run('/month')}>
                {t('openMonth')}
              </Button>
              <Button
                size="large"
                look="secondary"
                icon={faFileImport}
                isDisabled={finish.pending}
                onPress={() => finish.run('/settings/import')}
              >
                {t('bringSheet')}
              </Button>
            </Question>
          )}
          {step > 0 && (
            <Button look="quiet" className="self-start" onPress={() => setStep(step - 1)}>
              {common('back')}
            </Button>
          )}
        </div>
        <MascotEgg
          mood={mood}
          color={color}
          priority
          className="order-1 mx-auto h-64 md:order-2 md:h-auto md:w-full"
        />
      </div>
    </main>
  );
}

function Question({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <>
      <header>
        <h1 className="font-semibold text-4xl tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 text-lg text-soft">{text}</p>
      </header>
      {children}
    </>
  );
}

function Cards() {
  const t = useTranslations('welcome');
  const { paymentMethods } = useSetup();
  const [isAdding, setIsAdding] = useState(false);
  const cards = paymentMethods.filter(({ kind }) => kind === 'credit_card');
  return (
    <>
      {cards.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {cards.map(({ id, name, color, dueDay }) => (
            <li key={id}>
              <CreditCard name={name} color={color} dueDay={dueDay ?? 1} />
            </li>
          ))}
        </ul>
      )}
      <Button size="large" look="secondary" icon={faPlus} onPress={() => setIsAdding(true)}>
        {t(cards.length > 0 ? 'addAnotherCard' : 'addCard')}
      </Button>
      <PaymentMethodDialog isOpen={isAdding} method={null} onClose={() => setIsAdding(false)} />
    </>
  );
}
