'use client';

import { faCopy, faShieldHalved } from '@fortawesome/free-solid-svg-icons';
import {
  type AuthenticatorSetup,
  authenticatorCodeSchema,
  type RecoveryCodes,
} from '@hestia/contracts';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Form } from 'react-aria-components';
import { encode } from 'uqr';
import { Button } from '@/design/button';
import { CodeField } from '@/design/code-field';
import { Confirmation, Dialog } from '@/design/dialog';
import { Notice } from '@/design/notice';
import { useToast } from '@/design/toast';
import { api } from '@/lib/api';
import { queries } from '@/lib/queries';
import { useAction } from '@/lib/use-action';
import { validate } from '@/lib/validate';
import { useConfirmed } from './confirm-identity';
import { SettingRow } from './panel';

type Stage = { setup: AuthenticatorSetup } | { codes: string[] } | 'turning-off' | null;

export function AuthenticatorRow() {
  const client = useQueryClient();
  const confirmed = useConfirmed();
  const toast = useToast();
  const t = useTranslations('security');
  const common = useTranslations('common');
  const { data: me } = useQuery(queries.me());
  const [stage, setStage] = useState<Stage>(null);
  const refresh = () => client.invalidateQueries({ queryKey: queries.me().queryKey });

  const start = useAction(async () => {
    setStage({ setup: await confirmed(() => api.post('/account/authenticator')) });
  });
  const renew = useAction(async () => {
    setStage(await confirmed(() => api.post<RecoveryCodes>('/account/recovery-codes')));
  });
  const turnOff = useAction(async () => {
    await confirmed(() => api.delete('/account/authenticator'));
    await refresh();
    toast(t('turnedOff'));
    setStage(null);
  });
  const problem = start.error ?? renew.error;
  const close = () => setStage(null);
  const isOn = me?.authenticatorEnabled;
  return (
    <>
      <SettingRow
        title={t('authenticator')}
        detail={t(isOn ? 'authenticatorOn' : 'authenticatorOff')}
      >
        {isOn ? (
          <>
            <Button size="small" look="secondary" onPress={() => renew.run()}>
              {t('newCodes')}
            </Button>
            <Button size="small" look="danger" onPress={() => setStage('turning-off')}>
              {common('turnOff')}
            </Button>
          </>
        ) : (
          <Button
            size="small"
            icon={faShieldHalved}
            isPending={start.pending}
            onPress={() => start.run()}
          >
            {common('turnOn')}
          </Button>
        )}
      </SettingRow>
      {problem && problem.code !== 'CONFIRM_IDENTITY' && (
        <Notice tone="problem">{problem.message}</Notice>
      )}
      <Dialog
        title={t('turnOnTitle')}
        isOpen={stage !== null && typeof stage === 'object' && 'setup' in stage}
        onClose={close}
      >
        {stage !== null && typeof stage === 'object' && 'setup' in stage && (
          <SetupForm
            setup={stage.setup}
            onDone={async (codes) => {
              setStage({ codes });
              await refresh();
            }}
          />
        )}
      </Dialog>
      <Dialog
        title={t('keepCodes')}
        isOpen={stage !== null && typeof stage === 'object' && 'codes' in stage}
        onClose={close}
      >
        {stage !== null && typeof stage === 'object' && 'codes' in stage && (
          <Codes codes={stage.codes} onDone={close} />
        )}
      </Dialog>
      <Confirmation
        title={t('turnOffTitle')}
        isOpen={stage === 'turning-off'}
        onClose={close}
        error={turnOff.error?.message}
        actions={[
          { label: common('turnOff'), pending: turnOff.pending, onPress: () => turnOff.run() },
        ]}
      >
        {t('turnOffText')}
      </Confirmation>
    </>
  );
}

function QrCode({ text }: { text: string }) {
  const t = useTranslations('security');
  const { data, size } = encode(text, { border: 2 });
  const path = data
    .flatMap((row, y) => row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : [])))
    .join('');
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={t('qrCode')}
      shapeRendering="crispEdges"
      className="mx-auto w-52 rounded-control bg-white text-coal"
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}

function SetupForm({
  setup,
  onDone,
}: {
  setup: AuthenticatorSetup;
  onDone: (codes: string[]) => Promise<void>;
}) {
  const t = useTranslations('security');
  const common = useTranslations('common');
  const [code, setCode] = useState('');
  const confirmed = useConfirmed();
  const enable = useAction(async (answer: string) => {
    const input = validate(authenticatorCodeSchema, { code: answer });
    const { codes } = await confirmed(() =>
      api.post<RecoveryCodes>('/account/authenticator/code', input),
    );
    await onDone(codes);
  });
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        void enable.run(code);
      }}
      validationErrors={enable.fields}
      validationBehavior="aria"
      className="flex flex-col gap-5"
    >
      <p>{t('scan')}</p>
      <QrCode text={setup.uri} />
      <p className="text-center text-sm text-soft">
        {t('typeInstead')}
        <code className="mt-1 block break-all font-mono font-semibold text-ink text-sm sm:text-base">
          {setup.secret.match(/.{1,4}/g)?.join(' ')}
        </code>
      </p>
      <CodeField label={t('codeShown')} value={code} onChange={setCode} onComplete={enable.run} />
      {enable.error && <Notice tone="problem">{enable.error.message}</Notice>}
      <Button type="submit" size="large" isPending={enable.pending}>
        {common('turnOn')}
      </Button>
    </Form>
  );
}

function Codes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const t = useTranslations('security');
  const toast = useToast();
  const copy = async () => {
    await navigator.clipboard.writeText(codes.join('\n'));
    toast(t('copied'));
  };
  return (
    <div className="flex flex-col gap-5">
      <p>{t('keepCodesText')}</p>
      <ul className="grid grid-cols-2 gap-2 rounded-control bg-butter p-4 text-center font-mono font-semibold text-coal">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex flex-col gap-2.5">
        <Button look="secondary" icon={faCopy} onPress={copy}>
          {t('copy')}
        </Button>
        <Button onPress={onDone}>{t('kept')}</Button>
      </div>
    </div>
  );
}
