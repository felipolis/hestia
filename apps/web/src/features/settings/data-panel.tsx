'use client';

import { faDownload, faFileImport, faPen } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { homeSettingsSchema } from '@hestia/contracts';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '@/design/button';
import { buttonClass } from '@/design/button-class';
import { Dialog } from '@/design/dialog';
import { MoneyField } from '@/design/money-field';
import { Notice } from '@/design/notice';
import { useToast } from '@/design/toast';
import { useFormat } from '@/i18n/use-format';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useSetup } from '@/lib/use-setup';
import { validate } from '@/lib/validate';
import { useConfirmed } from './confirm-identity';
import { Panel, SettingRow } from './panel';

export function DataPanel() {
  const t = useTranslations('settings');
  const common = useTranslations('common');
  const format = useFormat();
  const { openingBalance } = useSetup();
  const [isEditing, setIsEditing] = useState(false);
  const confirmed = useConfirmed();
  const toast = useToast();
  const download = useAction(async () => {
    const data = await confirmed(() => api.get<object>('/account/export'));
    const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'hestia.json';
    link.click();
    URL.revokeObjectURL(link.href);
    toast(t('downloaded'));
  });
  return (
    <Panel id="data" title={t('data')}>
      <SettingRow
        title={t('openingBalance')}
        detail={t('openingBalanceDetail', { amount: format.money(openingBalance) })}
      >
        <Button size="small" look="secondary" icon={faPen} onPress={() => setIsEditing(true)}>
          {common('change')}
        </Button>
      </SettingRow>
      <SettingRow title={t('spreadsheet')} detail={t('spreadsheetDetail')}>
        <Link href="/settings/import" className={buttonClass('secondary', 'small')}>
          <FontAwesomeIcon icon={faFileImport} />
          {t('import')}
        </Link>
      </SettingRow>
      <SettingRow title={t('copy')} detail={t('copyDetail')}>
        <Button
          size="small"
          look="secondary"
          icon={faDownload}
          isPending={download.pending}
          onPress={() => download.run()}
        >
          {t('download')}
        </Button>
      </SettingRow>
      {download.error && download.error.code !== 'CONFIRM_IDENTITY' && (
        <Notice tone="problem">{download.error.message}</Notice>
      )}
      <Dialog title={t('openingBalance')} isOpen={isEditing} onClose={() => setIsEditing(false)}>
        <OpeningBalanceForm initial={openingBalance} onDone={() => setIsEditing(false)} />
      </Dialog>
    </Panel>
  );
}

function OpeningBalanceForm({ initial, onDone }: { initial: number; onDone: () => void }) {
  const t = useTranslations();
  const client = useQueryClient();
  const [openingBalance, setOpeningBalance] = useState(initial);
  const save = useAction(async () => {
    await api.put('/setup', validate(homeSettingsSchema, { openingBalance }));
    await client.invalidateQueries();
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
      <MoneyField
        big
        autoFocus
        negative
        label={t('settings.openingBalanceLabel')}
        name="openingBalance"
        value={openingBalance}
        onChange={setOpeningBalance}
        hint={t('settings.openingBalanceHint')}
      />
      {save.error && <Notice tone="problem">{save.error.message}</Notice>}
      <Button type="submit" size="large" isPending={save.pending}>
        {t('common.save')}
      </Button>
    </Form>
  );
}
