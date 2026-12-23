'use client';

import { faFingerprint } from '@fortawesome/free-solid-svg-icons';
import {
  type SignInResult,
  type SignInSecondStepInput,
  signInSchema,
  signInSecondStepSchema,
} from '@hestia/contracts';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '@/design/button';
import { CodeField } from '@/design/code-field';
import { Field } from '@/design/field';
import { Notice } from '@/design/notice';
import { api } from '@/lib/api';
import { signInWithPasskey } from '@/lib/passkeys';
import { useAction } from '@/lib/use-action';
import { validate } from '@/lib/validate';
import { EntranceTitle, enterHome, linkClass } from './parts';

type SecondStep = Extract<SignInResult, { status: 'second-step' }>;

export function SignInFlow() {
  const t = useTranslations('entrance');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<SecondStep | null>(null);

  const start = useAction(async () => {
    const input = validate(signInSchema, { email, password });
    const result = await api.post<SignInResult>('/auth/sign-in', input);
    if (result.status === 'signed-in') enterHome();
    else setStep(result);
  });
  const withPasskey = useAction(async () => {
    await signInWithPasskey();
    enterHome();
  });

  if (step) return <SecondStepForm step={step} email={email} onBack={() => setStep(null)} />;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void start.run();
  };
  const problem = start.error ?? withPasskey.error;
  return (
    <>
      <EntranceTitle title={t('signInTitle')}>{t('signInText')}</EntranceTitle>
      <Form
        onSubmit={submit}
        validationErrors={start.fields}
        validationBehavior="aria"
        className="flex flex-col gap-5"
      >
        <Field
          type="email"
          label={t('email')}
          name="email"
          value={email}
          onChange={setEmail}
          autoComplete="username"
          inputMode="email"
        />
        <Field
          type="password"
          label={t('password')}
          name="password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        <Link href="/reset-password" className={`${linkClass} -mt-2 self-start text-sm`}>
          {t('forgot')}
        </Link>
        {problem && <Notice tone="problem">{problem.message}</Notice>}
        <Button type="submit" size="large" isPending={start.pending}>
          {t('signIn')}
        </Button>
        <Button
          look="secondary"
          size="large"
          icon={faFingerprint}
          isPending={withPasskey.pending}
          onPress={() => withPasskey.run()}
        >
          {t('withPasskey')}
        </Button>
      </Form>
      <p className="mt-8 text-soft">
        {t.rich('firstTime', {
          link: (chunks) => (
            <Link href="/sign-up" className={linkClass}>
              {chunks}
            </Link>
          ),
        })}
      </p>
    </>
  );
}

function SecondStepForm({
  step,
  email,
  onBack,
}: {
  step: SecondStep;
  email: string;
  onBack: () => void;
}) {
  const t = useTranslations('entrance');
  const common = useTranslations('common');
  const [code, setCode] = useState('');
  const [isRecovery, setIsRecovery] = useState(false);
  const finish = useAction(async (answer: string) => {
    const method = isRecovery ? 'recovery' : step.method;
    const input = { method, ticketId: step.ticketId, code: answer };
    const valid = validate<SignInSecondStepInput>(signInSecondStepSchema, input);
    try {
      await api.post('/auth/sign-in/second-step', valid);
    } catch (error) {
      setCode('');
      throw error;
    }
    enterHome();
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void finish.run(code);
  };
  return (
    <>
      <EntranceTitle title={t(step.method === 'email' ? 'checkEmail' : 'oneMoreStep')}>
        {step.method === 'email'
          ? t('newDevice', { email })
          : t(isRecovery ? 'typeRecovery' : 'openAuthenticator')}
      </EntranceTitle>
      <Form
        onSubmit={submit}
        validationErrors={finish.fields}
        validationBehavior="aria"
        className="flex flex-col gap-5"
      >
        {isRecovery ? (
          <Field
            autoFocus
            label={t('recoveryCode')}
            name="code"
            value={code}
            onChange={setCode}
            autoComplete="off"
          />
        ) : (
          <CodeField label={t('code')} value={code} onChange={setCode} onComplete={finish.run} />
        )}
        {finish.error && <Notice tone="problem">{finish.error.message}</Notice>}
        <Button type="submit" size="large" isPending={finish.pending}>
          {common('confirm')}
        </Button>
        {step.method === 'authenticator' && (
          <Button
            look="quiet"
            onPress={() => {
              setCode('');
              setIsRecovery(!isRecovery);
            }}
          >
            {t(isRecovery ? 'useApp' : 'withoutApp')}
          </Button>
        )}
        <Button look="quiet" onPress={onBack}>
          {common('back')}
        </Button>
      </Form>
    </>
  );
}
