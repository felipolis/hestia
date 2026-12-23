'use client';

import {
  faDesktop,
  faFingerprint,
  faMobileScreen,
  faTrash,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { changePasswordSchema, type SessionSummary } from '@hestia/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Form } from 'react-aria-components';
import { Mascot } from '@/design/brand';
import { Button, IconButton } from '@/design/button';
import { Dialog } from '@/design/dialog';
import { Field } from '@/design/field';
import { Notice } from '@/design/notice';
import { useToast } from '@/design/toast';
import { PasswordField } from '@/features/entrance/sign-up';
import { useFormat } from '@/i18n/use-format';
import { api } from '@/lib/api';
import { addPasskey } from '@/lib/passkeys';
import { queries } from '@/lib/queries';
import { useAction } from '@/lib/use-action';
import { validate } from '@/lib/validate';
import { AuthenticatorRow } from './authenticator-row';
import { useConfirmed } from './confirm-identity';
import { Panel, SettingRow } from './panel';

export function SecurityPanel() {
  const t = useTranslations('security');
  const settings = useTranslations('settings');
  const common = useTranslations('common');
  const [isChanging, setIsChanging] = useState(false);
  return (
    <Panel id="security" title={settings('security')} description={t('text')}>
      <AuthenticatorRow />
      <Passkeys />
      <SettingRow title={t('password')} detail={t('passwordDetail')}>
        <Button size="small" look="secondary" onPress={() => setIsChanging(true)}>
          {common('change')}
        </Button>
      </SettingRow>
      <Sessions />
      <Dialog title={t('changePassword')} isOpen={isChanging} onClose={() => setIsChanging(false)}>
        <PasswordForm onDone={() => setIsChanging(false)} />
      </Dialog>
    </Panel>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const client = useQueryClient();
  const confirmed = useConfirmed();
  const toast = useToast();
  const t = useTranslations();
  const [password, setPassword] = useState('');
  const save = useAction(async () => {
    const input = validate(changePasswordSchema, { password });
    await confirmed(() => api.put('/account/password', input));
    await client.invalidateQueries({ queryKey: queries.sessions().queryKey });
    toast(t('security.passwordChanged'));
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
      <Mascot mood="guarding" className="mx-auto h-36 w-auto" />
      <PasswordField label={t('entrance.newPassword')} value={password} onChange={setPassword} />
      {save.error && <Notice tone="problem">{save.error.message}</Notice>}
      <Button type="submit" size="large" isPending={save.pending}>
        {t('security.changePassword')}
      </Button>
    </Form>
  );
}

function Passkeys() {
  const client = useQueryClient();
  const confirmed = useConfirmed();
  const toast = useToast();
  const t = useTranslations('security');
  const common = useTranslations('common');
  const format = useFormat();
  const { data: passkeys = [] } = useQuery(queries.passkeys());
  const [isAdding, setIsAdding] = useState(false);
  const refresh = () => client.invalidateQueries({ queryKey: queries.me().queryKey });
  const remove = useAction(async (id: string) => {
    await confirmed(() => api.delete(`/account/passkeys/${id}`));
    await refresh();
    toast(t('passkeyRemoved'));
  });
  return (
    <>
      <SettingRow title={t('passkeys')} detail={t('passkeysDetail')}>
        <Button
          size="small"
          look="secondary"
          icon={faFingerprint}
          onPress={() => setIsAdding(true)}
        >
          {common('add')}
        </Button>
      </SettingRow>
      {passkeys.length > 0 && (
        <ul className="flex flex-col gap-2">
          {passkeys.map(({ id, name, lastUsedAt }) => (
            <li
              key={id}
              className="flex items-center gap-3 rounded-control bg-sunken py-2 pr-2 pl-4"
            >
              <p className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{name}</span>
                <span className="text-sm text-soft">
                  {lastUsedAt
                    ? t('passkeyUsed', { moment: format.moment(lastUsedAt) })
                    : t('passkeyUnused')}
                </span>
              </p>
              <IconButton
                icon={faTrash}
                label={t('remove', { name })}
                onPress={() => remove.run(id)}
              />
            </li>
          ))}
        </ul>
      )}
      {remove.error && remove.error.code !== 'CONFIRM_IDENTITY' && (
        <Notice tone="problem">{remove.error.message}</Notice>
      )}
      <Dialog title={t('newPasskey')} isOpen={isAdding} onClose={() => setIsAdding(false)}>
        <PasskeyForm
          onDone={async () => {
            await refresh();
            setIsAdding(false);
            toast(t('passkeyAdded'));
          }}
        />
      </Dialog>
    </>
  );
}

function PasskeyForm({ onDone }: { onDone: () => Promise<void> }) {
  const confirmed = useConfirmed();
  const t = useTranslations('security');
  const [name, setName] = useState('');
  const add = useAction(async () => {
    await confirmed(() => addPasskey(name.trim() || t('myPasskey')));
    await onDone();
  });
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        void add.run();
      }}
      validationErrors={add.fields}
      validationBehavior="aria"
      className="flex flex-col gap-5"
    >
      <Field
        autoFocus
        label={t('passkeyName')}
        name="name"
        value={name}
        onChange={setName}
        placeholder={t('passkeyExample')}
        hint={t('passkeyHint')}
        autoComplete="off"
      />
      {add.error && <Notice tone="problem">{add.error.message}</Notice>}
      <Button type="submit" size="large" icon={faFingerprint} isPending={add.pending}>
        {t('createPasskey')}
      </Button>
    </Form>
  );
}

const isPhone = ({ device }: SessionSummary) => /android|iphone|ipad/i.test(device);

function Sessions() {
  const client = useQueryClient();
  const t = useTranslations('security');
  const format = useFormat();
  const nameOf = ({ device }: SessionSummary) => device || t('unknownDevice');
  const { data: sessions = [] } = useQuery(queries.sessions());
  const refresh = () => client.invalidateQueries({ queryKey: queries.sessions().queryKey });
  const close = useAction(async (id: string) => {
    await api.delete(`/account/sessions/${id}`);
    await refresh();
  });
  const closeOthers = useAction(async () => {
    await api.delete('/account/sessions');
    await refresh();
  });
  const problem = close.error ?? closeOthers.error;
  return (
    <>
      <SettingRow title={t('devices')} detail={t('devicesDetail')}>
        {sessions.length > 1 && (
          <Button
            size="small"
            look="secondary"
            isPending={closeOthers.pending}
            onPress={() => closeOthers.run()}
          >
            {t('signOutOthers')}
          </Button>
        )}
      </SettingRow>
      <ul className="flex flex-col gap-2">
        {sessions.map((session) => (
          <li
            key={session.id}
            className="flex min-h-15 items-center gap-3 rounded-control bg-sunken py-2 pr-2 pl-4"
          >
            <FontAwesomeIcon
              icon={isPhone(session) ? faMobileScreen : faDesktop}
              className="w-5! text-soft"
            />
            <p className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{nameOf(session)}</span>
              <span className="text-sm text-soft">
                {session.current
                  ? t('thisDevice')
                  : t('seenAt', { moment: format.moment(session.lastSeenAt) })}
              </span>
            </p>
            {!session.current && (
              <IconButton
                icon={faXmark}
                label={t('signOutOf', { name: nameOf(session) })}
                onPress={() => close.run(session.id)}
              />
            )}
          </li>
        ))}
      </ul>
      {problem && <Notice tone="problem">{problem.message}</Notice>}
    </>
  );
}
