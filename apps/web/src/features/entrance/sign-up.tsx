'use client';

import { emailCodeSchema, PASSWORD_MIN, signUpSchema, type Ticket } from '@hestia/contracts';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '@/design/button';
import { Checkbox } from '@/design/choices';
import { CodeField } from '@/design/code-field';
import { Field } from '@/design/field';
import { Notice } from '@/design/notice';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { validate } from '@/lib/validate';
import { EntranceTitle, enterHome, linkClass } from './parts';

export function SignUpFlow() {
  const t = useTranslations('entrance');
  const [draft, setDraft] = useState({ name: '', email: '', password: '', acceptedTerms: false });
  const [ticketId, setTicketId] = useState<string | null>(null);
  const change = (changes: Partial<typeof draft>) => setDraft({ ...draft, ...changes });

  const start = useAction(async () => {
    const ticket = await api.post<Ticket>('/auth/sign-up', validate(signUpSchema, draft));
    setTicketId(ticket.ticketId);
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void start.run();
  };

  if (ticketId) {
    return <SignUpCode ticketId={ticketId} email={draft.email} onBack={() => setTicketId(null)} />;
  }
  return (
    <>
      <EntranceTitle title={t('signUpTitle')}>{t('signUpText')}</EntranceTitle>
      <Form
        onSubmit={submit}
        validationErrors={start.fields}
        validationBehavior="aria"
        className="flex flex-col gap-5"
      >
        <Field
          label={t('yourName')}
          name="name"
          value={draft.name}
          onChange={(name) => change({ name })}
          autoComplete="given-name"
        />
        <Field
          type="email"
          label={t('email')}
          name="email"
          value={draft.email}
          onChange={(email) => change({ email })}
          autoComplete="username"
          inputMode="email"
        />
        <PasswordField value={draft.password} onChange={(password) => change({ password })} />
        <Checkbox
          name="acceptedTerms"
          isSelected={draft.acceptedTerms}
          onChange={(acceptedTerms) => change({ acceptedTerms })}
        >
          {t.rich('terms', {
            terms: (chunks) => (
              <Link href="/terms" target="_blank" className={linkClass}>
                {chunks}
              </Link>
            ),
            privacy: (chunks) => (
              <Link href="/privacy" target="_blank" className={linkClass}>
                {chunks}
              </Link>
            ),
          })}
        </Checkbox>
        {start.error && (
          <Notice tone="problem">{start.fields.acceptedTerms ?? start.error.message}</Notice>
        )}
        <Button type="submit" size="large" isPending={start.pending}>
          {t('signUp')}
        </Button>
      </Form>
      <p className="mt-8 text-soft">
        {t.rich('haveAccount', {
          link: (chunks) => (
            <Link href="/sign-in" className={linkClass}>
              {chunks}
            </Link>
          ),
        })}
      </p>
    </>
  );
}

export function PasswordField({
  label,
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (password: string) => void;
}) {
  const t = useTranslations('entrance');
  const missing = PASSWORD_MIN - value.length;
  return (
    <Field
      type="password"
      label={label ?? t('password')}
      name="password"
      value={value}
      onChange={onChange}
      autoComplete="new-password"
      hint={value && missing > 0 ? t('passwordMissing', { count: missing }) : t('passwordHint')}
    />
  );
}

function SignUpCode({
  ticketId,
  email,
  onBack,
}: {
  ticketId: string;
  email: string;
  onBack: () => void;
}) {
  const t = useTranslations('entrance');
  const common = useTranslations('common');
  const [code, setCode] = useState('');
  const finish = useAction(async (answer: string) => {
    try {
      await api.post('/auth/sign-up/code', validate(emailCodeSchema, { ticketId, code: answer }));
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
      <EntranceTitle title={t('checkEmail')}>{t('codeSent', { email })}</EntranceTitle>
      <Form
        onSubmit={submit}
        validationErrors={finish.fields}
        validationBehavior="aria"
        className="flex flex-col gap-5"
      >
        <CodeField label={t('code')} value={code} onChange={setCode} onComplete={finish.run} />
        {finish.error && <Notice tone="problem">{finish.error.message}</Notice>}
        <Button type="submit" size="large" isPending={finish.pending}>
          {common('confirm')}
        </Button>
        <Button look="quiet" onPress={onBack}>
          {t('fixEmail')}
        </Button>
      </Form>
    </>
  );
}
