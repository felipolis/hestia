'use client';

import type { ConfirmIdentityInput, Me } from '@hestia/contracts';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { createContext, type ReactNode, useContext, useRef, useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '@/design/button';
import { CodeField } from '@/design/code-field';
import { Dialog } from '@/design/dialog';
import { Field } from '@/design/field';
import { Notice } from '@/design/notice';
import { api } from '@/lib/api';
import { Problem } from '@/lib/problem';
import { queries } from '@/lib/queries';
import { useAction } from '@/lib/use-action';

type Guard = <Answer>(action: () => Promise<Answer>) => Promise<Answer>;
const GuardContext = createContext<Guard | null>(null);

/**
 * Wraps a sensitive change: when the API wants to be sure of who is there, asks for the password
 * or the authenticator and then carries on from where it stopped.
 */
export function useConfirmed(): Guard {
  const guard = useContext(GuardContext);
  if (!guard) throw new Error('useConfirmed must be inside ConfirmIdentityProvider');
  return guard;
}

export function ConfirmIdentityProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('settings');
  const [asking, setAsking] = useState(false);
  const answer = useRef<(confirmed: boolean) => void>(() => {});
  const { data: me } = useQuery(queries.me());

  const guard: Guard = async (action) => {
    try {
      return await action();
    } catch (error) {
      if (!(error instanceof Problem) || error.code !== 'CONFIRM_IDENTITY') throw error;
      const confirmed = await new Promise<boolean>((resolve) => {
        answer.current = resolve;
        setAsking(true);
      });
      if (!confirmed) throw error;
      return action();
    }
  };
  const settle = (confirmed: boolean) => {
    setAsking(false);
    answer.current(confirmed);
  };
  return (
    <GuardContext value={guard}>
      {children}
      <Dialog title={t('confirmTitle')} isOpen={asking} onClose={() => settle(false)}>
        {me && <IdentityForm me={me} onConfirmed={() => settle(true)} />}
      </Dialog>
    </GuardContext>
  );
}

function IdentityForm({ me, onConfirmed }: { me: Me; onConfirmed: () => void }) {
  const t = useTranslations('settings');
  const common = useTranslations('common');
  const entrance = useTranslations('entrance');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [method, setMethod] = useState<ConfirmIdentityInput['method']>('password');
  const confirm = useAction(async (input: ConfirmIdentityInput) => {
    try {
      await api.post('/account/confirm-identity', input);
    } catch (error) {
      setCode('');
      // Here only the password was asked, so only the password can be wrong.
      if (error instanceof Problem && error.code === 'WRONG_CREDENTIALS') {
        throw new Problem('WRONG_PASSWORD');
      }
      throw error;
    }
    onConfirmed();
  });
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        void confirm.run(
          method === 'password' ? { method, password } : { method: 'authenticator', code },
        );
      }}
      validationErrors={confirm.fields}
      validationBehavior="aria"
      className="flex flex-col gap-5"
    >
      <p className="text-soft">{t('confirmText')}</p>
      {method === 'password' ? (
        <Field
          autoFocus
          type="password"
          label={t('yourPassword')}
          name="password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
      ) : (
        <CodeField label={entrance('authenticatorCode')} value={code} onChange={setCode} />
      )}
      {confirm.error && <Notice tone="problem">{confirm.error.message}</Notice>}
      <Button type="submit" size="large" isPending={confirm.pending}>
        {common('confirm')}
      </Button>
      {me.authenticatorEnabled && (
        <Button
          look="quiet"
          onPress={() => setMethod(method === 'password' ? 'authenticator' : 'password')}
        >
          {t(method === 'password' ? 'useAuthenticator' : 'usePassword')}
        </Button>
      )}
    </Form>
  );
}
