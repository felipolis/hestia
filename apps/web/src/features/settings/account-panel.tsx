'use client';

import { faRightFromBracket, faTrash } from '@fortawesome/free-solid-svg-icons';
import {
  changeEmailSchema,
  emailCodeSchema,
  type Ticket,
  updateProfileSchema,
} from '@hestia/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '@/design/button';
import { CodeField } from '@/design/code-field';
import { Confirmation, Dialog } from '@/design/dialog';
import { Field } from '@/design/field';
import { Notice } from '@/design/notice';
import { useToast } from '@/design/toast';
import { api } from '@/lib/api';
import { queries } from '@/lib/queries';
import { useAction } from '@/lib/use-action';
import { validate } from '@/lib/validate';
import { useConfirmed } from './confirm-identity';
import { Panel, SettingRow } from './panel';

/** Leaves with a whole new page, so nothing of the account stays in memory. */
const leave = () => window.location.assign('/');

export function AccountPanel() {
  const t = useTranslations('settings');
  const common = useTranslations('common');
  const { data: me } = useQuery(queries.me());
  const [editing, setEditing] = useState<'name' | 'email' | 'delete' | null>(null);
  const confirmed = useConfirmed();
  const signOut = useAction(async () => {
    await api.post('/auth/sign-out');
    leave();
  });
  const remove = useAction(async () => {
    await confirmed(() => api.delete('/account'));
    leave();
  });
  const close = () => setEditing(null);
  if (!me) return null;
  return (
    <Panel id="account" title={t('account')}>
      <SettingRow title={common('name')} detail={me.name}>
        <Button size="small" look="secondary" onPress={() => setEditing('name')}>
          {common('change')}
        </Button>
      </SettingRow>
      <SettingRow title={t('email')} detail={<span className="break-all">{me.email}</span>}>
        <Button size="small" look="secondary" onPress={() => setEditing('email')}>
          {common('change')}
        </Button>
      </SettingRow>
      <SettingRow title={t('signOut')} detail={t('signOutDetail')}>
        <Button
          size="small"
          look="secondary"
          icon={faRightFromBracket}
          isPending={signOut.pending}
          onPress={() => signOut.run()}
        >
          {t('signOut')}
        </Button>
      </SettingRow>
      <SettingRow title={t('deleteAccount')} detail={t('deleteAccountDetail')}>
        <Button size="small" look="danger" icon={faTrash} onPress={() => setEditing('delete')}>
          {common('delete')}
        </Button>
      </SettingRow>
      <Dialog title={t('yourName')} isOpen={editing === 'name'} onClose={close}>
        <NameForm initial={me.name} onDone={close} />
      </Dialog>
      <Dialog title={t('changeEmail')} isOpen={editing === 'email'} onClose={close}>
        <EmailForm onDone={close} />
      </Dialog>
      <Confirmation
        title={t('deleteTitle')}
        isOpen={editing === 'delete'}
        onClose={close}
        error={remove.error?.message}
        actions={[{ label: t('deleteAll'), pending: remove.pending, onPress: () => remove.run() }]}
      >
        {t('deleteText')}
      </Confirmation>
    </Panel>
  );
}

function NameForm({ initial, onDone }: { initial: string; onDone: () => void }) {
  const client = useQueryClient();
  const t = useTranslations();
  const [name, setName] = useState(initial);
  const save = useAction(async () => {
    await api.patch('/account', validate(updateProfileSchema, { name }));
    await client.invalidateQueries({ queryKey: queries.me().queryKey });
    onDone();
  });
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        void save.run();
      }}
      validationErrors={save.fields}
      validationBehavior="aria"
      className="flex flex-col gap-5"
    >
      <Field
        autoFocus
        label={t('settings.nameLabel')}
        name="name"
        value={name}
        onChange={setName}
      />
      {save.error && <Notice tone="problem">{save.error.message}</Notice>}
      <Button type="submit" size="large" isPending={save.pending}>
        {t('common.save')}
      </Button>
    </Form>
  );
}

function EmailForm({ onDone }: { onDone: () => void }) {
  const client = useQueryClient();
  const confirmed = useConfirmed();
  const toast = useToast();
  const t = useTranslations();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [ticketId, setTicketId] = useState<string | null>(null);
  const start = useAction(async () => {
    const input = validate(changeEmailSchema, { email });
    setTicketId((await confirmed(() => api.post<Ticket>('/account/email', input))).ticketId);
  });
  const finish = useAction(async (answer: string) => {
    const input = validate(emailCodeSchema, { ticketId, code: answer });
    await confirmed(() => api.post('/account/email/code', input));
    await client.invalidateQueries({ queryKey: queries.me().queryKey });
    toast(t('settings.emailChanged'));
    onDone();
  });
  const step = ticketId ? finish : start;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void (ticketId ? finish.run(code) : start.run());
  };
  return (
    <Form
      onSubmit={submit}
      validationErrors={step.fields}
      validationBehavior="aria"
      className="flex flex-col gap-5"
    >
      {ticketId ? (
        <CodeField
          label={t('settings.codeSentTo', { email })}
          value={code}
          onChange={setCode}
          onComplete={finish.run}
        />
      ) : (
        <Field
          autoFocus
          type="email"
          label={t('settings.newEmail')}
          name="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
          inputMode="email"
        />
      )}
      {step.error && <Notice tone="problem">{step.error.message}</Notice>}
      <Button type="submit" size="large" isPending={step.pending}>
        {t(ticketId ? 'settings.changeEmail' : 'entrance.sendCode')}
      </Button>
    </Form>
  );
}
