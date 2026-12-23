'use client';

import { CURRENCIES, type Currency, type HomeSetup } from '@hestia/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { Segmented } from '@/design/choices';
import { useToast } from '@/design/toast';
import { FORMATS } from '@/i18n/format';
import { useCurrency } from '@/i18n/use-format';
import { api } from '@/lib/api';
import { queries } from '@/lib/queries';
import { useProblemText } from '@/lib/use-problem-text';

/** The screen changes at once; if the server refuses, reading again puts it back. */
function useChangeCurrency() {
  const client = useQueryClient();
  const describe = useProblemText();
  const toast = useToast();
  const { queryKey } = queries.setup();
  return useMutation({
    // One at a time, so that the last one chosen is the one that stays.
    scope: { id: 'currency' },
    mutationFn: (currency: Currency) => api.put('/setup/currency', { currency }),
    onMutate: async (currency) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData<HomeSetup>(queryKey, (setup) => setup && { ...setup, currency });
    },
    onError: (error) => toast(describe(error), true),
    onSettled: () => client.invalidateQueries({ queryKey }),
  }).mutate;
}

export function CurrencyChoice() {
  const t = useTranslations('currency');
  const locale = useLocale();
  const change = useChangeCurrency();
  return (
    <div className="flex max-w-md flex-col gap-2">
      <Segmented
        label={t('label')}
        options={CURRENCIES.map((value) => ({
          value,
          label: `${t(value)} (${FORMATS[locale][value].symbol})`,
        }))}
        value={useCurrency()}
        onChange={change}
      />
      <p className="text-sm text-soft">{t('hint')}</p>
    </div>
  );
}
