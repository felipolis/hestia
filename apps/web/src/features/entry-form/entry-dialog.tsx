'use client';

import type { Direction, Entry } from '@hestia/contracts';
import { type Month, monthOf, today } from '@hestia/money';
import { useTranslations } from 'next-intl';
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import { Dialog } from '@/design/dialog';
import { EntryForm } from './entry-form';

interface EntryDialogActions {
  create: (start: { month?: Month; direction?: Direction; paymentMethodId?: string }) => void;
  edit: (entry: Entry) => void;
}
type Opened =
  | { entry: Entry }
  | { entry: null; month: Month; direction: Direction; paymentMethodId: string | null };

const EntryDialogContext = createContext<EntryDialogActions | null>(null);

/** Opens the form of an entry from anywhere. */
export function useEntryDialog(): EntryDialogActions {
  const actions = useContext(EntryDialogContext);
  if (!actions) throw new Error('useEntryDialog must be inside EntryDialogProvider');
  return actions;
}

export function EntryDialogProvider({ children }: { children: ReactNode }) {
  const t = useTranslations('entry');
  const [opened, setOpened] = useState<Opened | null>(null);
  const actions = useMemo<EntryDialogActions>(
    () => ({
      create: ({ month = monthOf(today()), direction = 'expense', paymentMethodId = null }) =>
        setOpened({ entry: null, month, direction, paymentMethodId }),
      edit: (entry) => setOpened({ entry }),
    }),
    [],
  );
  // Changes with each new one, so that the form starts again, empty and from the top.
  const [turn, setTurn] = useState(0);
  const close = () => setOpened(null);
  return (
    <EntryDialogContext value={actions}>
      {children}
      <Dialog
        key={turn}
        isForm
        title={t(opened?.entry ? 'editTitle' : 'newTitle')}
        isOpen={opened !== null}
        onClose={close}
      >
        {opened && (
          <EntryForm
            entry={opened.entry}
            start={opened.entry ?? opened}
            onDone={close}
            onAnother={({ direction, paymentMethodId }) => {
              if (!opened.entry) setOpened({ ...opened, direction, paymentMethodId });
              setTurn(turn + 1);
            }}
          />
        )}
      </Dialog>
    </EntryDialogContext>
  );
}
