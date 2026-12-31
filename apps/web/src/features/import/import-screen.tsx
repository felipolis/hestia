'use client';

import { faFileArrowUp } from '@fortawesome/free-solid-svg-icons';
import { FORECAST_MONTHS, type ImportResult } from '@juno/contracts';
import { addMonths, monthOf, today } from '@juno/money';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FileTrigger } from 'react-aria-components';
import { MascotEgg } from '@/design/brand';
import { Button } from '@/design/button';
import { Checkbox } from '@/design/choices';
import { Notice } from '@/design/notice';
import { useToast } from '@/design/toast';
import { ScreenTitle } from '@/features/shell/screen-parts';
import { capitalize, type Format } from '@/i18n/format';
import { useFormat } from '@/i18n/use-format';
import { api } from '@/lib/api';
import { Problem } from '@/lib/problem';
import { queries } from '@/lib/queries';
import { useAction } from '@/lib/use-action';
import { useProblemText } from '@/lib/use-problem-text';
import { useSetup } from '@/lib/use-setup';
import { type ImportedMonth, readSpreadsheet } from './read-spreadsheet';

const MAX_BYTES = 10 * 1024 * 1024;

/** The file is read right here in the browser: only the months found in it are sent. */
async function readFile(file: File, format: Format): Promise<ImportedMonth[]> {
  if (file.size > MAX_BYTES) throw new Problem('FILE_TOO_LARGE');
  const { default: readXlsxFile } = await import('read-excel-file/universal-single-thread');
  const tabs = await readXlsxFile(file).catch(() => {
    throw new Problem('FILE_UNREADABLE');
  });
  const months = readSpreadsheet(tabs);
  if (months.length === 0) throw new Problem('FILE_WITHOUT_MONTHS');
  const limit = addMonths(monthOf(today()), FORECAST_MONTHS);
  const tooFar = months.find(({ month }) => month > limit);
  if (tooFar) {
    const values = { found: format.month(tooFar.month), limit: format.month(limit) };
    throw new Problem('FILE_TOO_FAR_AHEAD', { values });
  }
  return months;
}

export function ImportScreen() {
  const t = useTranslations('import');
  const format = useFormat();
  const [months, setMonths] = useState<ImportedMonth[] | null>(null);
  const read = useAction(async (file: File) => setMonths(await readFile(file, format)));
  return (
    <>
      <ScreenTitle>{t('title')}</ScreenTitle>
      {months ? (
        <Preview months={months} onCancel={() => setMonths(null)} />
      ) : (
        <div className="grid items-center gap-8 rounded-[2rem] bg-surface p-6 sm:p-9 md:grid-cols-[1fr_auto]">
          <div className="flex flex-col items-start gap-5">
            <p className="max-w-xl text-lg">{t('text')}</p>
            <ol className="list-decimal space-y-1 pl-5 text-soft marker:font-semibold marker:text-ink">
              <li>{t('download')}</li>
              <li>{t('choose')}</li>
              <li>{t('check')}</li>
            </ol>
            {read.error && <Notice tone="problem">{read.error.message}</Notice>}
            <FileTrigger
              acceptedFileTypes={['.xlsx']}
              onSelect={(files) => {
                const file = files?.[0];
                if (file) void read.run(file);
              }}
            >
              <Button size="large" icon={faFileArrowUp} isPending={read.pending}>
                {t('chooseFile')}
              </Button>
            </FileTrigger>
          </div>
          <MascotEgg mood="searching" className="mx-auto h-64" />
        </div>
      )}
    </>
  );
}

function Preview({ months, onCancel }: { months: ImportedMonth[]; onCancel: () => void }) {
  const t = useTranslations('import');
  const format = useFormat();
  const client = useQueryClient();
  const describe = useProblemText();
  const router = useRouter();
  const toast = useToast();
  const { openingBalance } = useSetup();
  const [first] = months;
  const last = months.at(-1);
  const { data: existing, error } = useQuery(
    queries.forecast(first?.month ?? '', last?.month ?? ''),
  );
  const filled = new Set(
    existing?.filter(({ income, expense }) => income + expense > 0).map(({ month }) => month),
  );
  const [choices, setChoices] = useState<Record<string, boolean>>({});
  const [importId] = useState(() => crypto.randomUUID());
  const [usesBalance, setUsesBalance] = useState(openingBalance === 0);
  // Months already holding entries start unchecked: bringing them again would count twice.
  const isChosen = (month: string) => choices[month] ?? !filled.has(month);
  const chosen = months.filter(({ month }) => isChosen(month));
  const startBalance = first && isChosen(first.month) ? first.openingBalance : null;

  const send = useAction(async () => {
    const { imported } = await api.post<ImportResult>('/import', {
      id: importId,
      openingBalance: usesBalance ? startBalance : null,
      entries: chosen.flatMap(({ entries }) => entries),
    });
    await client.invalidateQueries();
    toast(t('imported', { count: imported }));
    router.push(`/month/${chosen.at(-1)?.month}`);
  });

  return (
    <div className="flex flex-col gap-5">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {months.map(({ month, entries }) => {
          const add = (direction: string) =>
            entries.reduce(
              (sum, each) => sum + (each.direction === direction ? each.amount : 0),
              0,
            );
          return (
            <li key={month} className="rounded-card bg-surface p-5">
              <Checkbox
                isSelected={isChosen(month)}
                onChange={(selected) => setChoices({ ...choices, [month]: selected })}
              >
                <span className="font-semibold font-display text-xl">
                  {capitalize(format.month(month))}
                </span>
                <span className="block text-soft">{t('entries', { count: entries.length })}</span>
              </Checkbox>
              <dl className="mt-3 grid grid-cols-2 gap-2 pl-9 text-sm">
                <div>
                  <dt className="text-soft">{t('income')}</dt>
                  <dd className="font-semibold">{format.money(add('income'))}</dd>
                </div>
                <div>
                  <dt className="text-soft">{t('expense')}</dt>
                  <dd className="font-semibold">{format.money(add('expense'))}</dd>
                </div>
              </dl>
              {filled.has(month) && (
                <p className="mt-3 rounded-xl bg-shell px-3 py-2 font-medium text-coal text-sm">
                  {t('alreadyFilled')}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {startBalance !== null && (
        <div className="rounded-card bg-surface p-5">
          <Checkbox isSelected={usesBalance} onChange={setUsesBalance}>
            {t.rich('startWith', {
              amount: format.money(startBalance),
              month: format.monthName(first?.month ?? ''),
              strong: (chunks) => <strong>{chunks}</strong>,
            })}
          </Checkbox>
        </div>
      )}
      <Notice tone="tip">{t('tip')}</Notice>
      {send.error && <Notice tone="problem">{send.error.message}</Notice>}
      {error && <Notice tone="problem">{describe(error)}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button
          size="large"
          isDisabled={!existing || chosen.length === 0}
          isPending={send.pending}
          onPress={() => send.run()}
        >
          {t('submit', { count: chosen.length })}
        </Button>
        <Button size="large" look="quiet" onPress={onCancel}>
          {t('chooseAnother')}
        </Button>
      </div>
    </div>
  );
}
