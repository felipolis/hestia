'use client';

import {
  type PasswordResetResult,
  passwordResetRequestSchema,
  passwordResetSchema,
  type Ticket,
} from '@hestia/contracts';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '@/design/button';
import { buttonClass } from '@/design/button-class';
import { CodeField } from '@/design/code-field';
import { Field } from '@/design/field';
import { Notice } from '@/design/notice';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { validate } from '@/lib/validate';
import { EntranceTitle, linkClass } from './parts';
import { PasswordField } from './sign-up';

export function PasswordResetFlow() {
  const t = useTranslations('entrance');
  const [email, setEmail] = useState('');
  const [ticketId, setTicketId] = useState<string | null>(null);
  const start = useAction(async () => {
    const input = validate(passwordResetRequestSchema, { email });
    setTicketId((await api.post<Ticket>('/auth/password-reset', input)).ticketId);
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void start.run();
  };
  if (ticketId) return <NewPassword ticketId={ticketId} email={email} />;
  return (
    <>
      <EntranceTitle title={t('resetTitle')}>{t('resetText')}</EntranceTitle>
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
        {start.error && <Notice tone="problem">{start.error.message}</Notice>}
        <Button type="submit" size="large" isPending={start.pending}>
          {t('sendCode')}
        </Button>
      </Form>
      <Link href="/sign-in" className={`${linkClass} mt-8 self-start`}>
        {t('backToSignIn')}
      </Link>
    </>
  );
}

function NewPassword({ ticketId, email }: { ticketId: string; email: string }) {
  const t = useTranslations('entrance');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [secondFactor, setSecondFactor] = useState('');
  const [stage, setStage] = useState<'code' | 'second-factor' | 'done'>('code');
  const finish = useAction(async () => {
    const input = validate(passwordResetSchema, {
      ticketId,
      code,
      password,
      ...(secondFactor && { secondFactor }),
    });
    const { status } = await api.post<PasswordResetResult>('/auth/password-reset/code', input);
    setStage(status === 'done' ? 'done' : 'second-factor');
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void finish.run();
  };
  if (stage === 'done') {
    return (
      <>
        <EntranceTitle title={t('resetDoneTitle')}>{t('resetDoneText')}</EntranceTitle>
        <Link href="/sign-in" className={buttonClass('primary', 'large')}>
          {t('signIn')}
        </Link>
      </>
    );
  }
  return (
    <>
      <EntranceTitle title={t('newPasswordTitle')}>{t('newPasswordText', { email })}</EntranceTitle>
      <Form
        onSubmit={submit}
        validationErrors={finish.fields}
        validationBehavior="aria"
        className="flex flex-col gap-5"
      >
        <CodeField label={t('emailCode')} value={code} onChange={setCode} />
        <PasswordField label={t('newPassword')} value={password} onChange={setPassword} />
        {stage === 'second-factor' && (
          <Field
            autoFocus
            label={t('authenticatorCode')}
            name="secondFactor"
            value={secondFactor}
            onChange={setSecondFactor}
            autoComplete="off"
            hint={t('orRecoveryCode')}
          />
        )}
        {finish.error && <Notice tone="problem">{finish.error.message}</Notice>}
        <Button type="submit" size="large" isPending={finish.pending}>
          {t('changePassword')}
        </Button>
      </Form>
    </>
  );
}
