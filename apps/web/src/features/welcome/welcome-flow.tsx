'use client';

import { faArrowRight, faFileImport, faPlus } from '@fortawesome/free-solid-svg-icons';
import { homeSettingsSchema } from '@hestia/contracts';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Logo, Mascot, type Mood } from '@/design/brand';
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
  { mood: 'hello', color: 'bg-butter' },
  { mood: 'searching', color: 'bg-rose' },
  { mood: 'ecstatic', color: 'bg-honey' },
];

/** Three questions and the house is ready. */
export function WelcomeFlow({ name }: { name: string }) {
  const t = useTranslations('welcome');
  const common = useTranslations('common');
  const [step, setStep] = useState(0);
  const [openingBalance, setOpeningBalance] = useState(0);
  const { mood, color } = STEPS[step] ?? { mood: 'hello', color: 'bg-butter' };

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
            <span
              key={each.mood}
              aria-hidden
              className={clsx('h-6 w-5 rounded-arch', index <= step ? 'bg-ember' : 'bg-line')}
            />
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
        <div
          aria-hidden
          className={clsx(
            'order-1 mx-auto flex h-60 w-52 items-end justify-center rounded-t-full transition-colors duration-500 md:order-2 md:h-120 md:w-full',
            color,
          )}
        >
          <Mascot key={mood} mood={mood} priority className="h-[76%] w-auto animate-rise" />
        </div>
      </div>
    </main>
  );
}

function Question({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <>
      <header>
        <h1 className="font-extrabold text-4xl tracking-tight sm:text-5xl">{title}</h1>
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
