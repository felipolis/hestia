'use client';

import { homeSettingsSchema } from '@hestia/contracts';
import type { Cents } from '@hestia/money';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Form } from 'react-aria-components';
import { Button } from '@/design/button';
import { Dialog } from '@/design/dialog';
import { MoneyField } from '@/design/money-field';
import { Notice } from '@/design/notice';
import { useToast } from '@/design/toast';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useSetup } from '@/lib/use-setup';
import { validate } from '@/lib/validate';

/** Makes the balance match the bank: the difference goes to what there was at the start. */
export function AdjustBalanceDialog({
  currentBalance,
  isOpen,
  onClose,
}: {
  currentBalance: Cents;
  isOpen: boolean;
  onClose: () => void;
}) {
  const t = useTranslations('month');
  return (
    <Dialog title={t('adjustTitle')} isOpen={isOpen} onClose={onClose}>
      <AdjustBalanceForm currentBalance={currentBalance} onDone={onClose} />
    </Dialog>
  );
}

function AdjustBalanceForm({
  currentBalance,
  onDone,
}: {
  currentBalance: Cents;
  onDone: () => void;
}) {
  const t = useTranslations('month');
  const client = useQueryClient();
  const toast = useToast();
  const { openingBalance } = useSetup();
  const [balance, setBalance] = useState(currentBalance);
  const save = useAction(async () => {
    const input = { openingBalance: openingBalance + balance - currentBalance };
    await api.put('/setup', validate(homeSettingsSchema, input));
    await client.invalidateQueries();
    toast(t('adjusted'));
    onDone();
  });
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        void save.run();
      }}
      className="flex flex-col gap-5"
    >
      <MoneyField
        big
        autoFocus
        negative
        label={t('adjustLabel')}
        name="balance"
        value={balance}
        onChange={setBalance}
        hint={t('adjustHint')}
      />
      {save.error && <Notice tone="problem">{save.error.message}</Notice>}
      <Button type="submit" size="large" isPending={save.pending}>
        {t('adjust')}
      </Button>
    </Form>
  );
}
