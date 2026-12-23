import type { Entry, MonthView } from '@hestia/contracts';
import type { Month, MonthBalance } from '@hestia/money';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/design/toast';
import { api } from '@/lib/api';
import { queries } from '@/lib/queries';
import { useMoneyChange } from '@/lib/use-money-change';
import { useProblemText } from '@/lib/use-problem-text';

/** The month as it will be once the payment is recorded, to show it right away. */
function withPaid(view: MonthView, ids: Set<string>, paid: boolean): MonthView {
  const balance: MonthBalance = { ...view.balance };
  const entries = view.entries.map((entry): Entry => {
    if (!ids.has(entry.id) || entry.paid === paid) return entry;
    const change = paid ? entry.amount : -entry.amount;
    if (entry.direction === 'income') {
      balance.paidIncome += change;
      balance.currentBalance += change;
    } else {
      balance.paidExpense += change;
      balance.currentBalance -= change;
    }
    return { ...entry, paid, estimated: entry.estimated && !paid };
  });
  return { ...view, balance, entries };
}

interface PaidChange {
  entries: Entry[];
  paid: boolean;
  /** Set when it is the whole bill of a card or other way to pay. */
  paymentMethodId?: string;
}

/** Records payments, one by one or a whole bill, without making the person wait. */
export function usePaidChange(month: Month) {
  const client = useQueryClient();
  const refresh = useMoneyChange();
  const toast = useToast();
  const describe = useProblemText();
  const { queryKey } = queries.month(month);
  const { mutate } = useMutation({
    mutationFn: ({ entries: [first], paid, paymentMethodId }: PaidChange) =>
      paymentMethodId
        ? api.post(`/months/${month}/bill`, { paymentMethodId, paid })
        : api.patch(`/entries/${first?.id}`, { paid }),
    onMutate: async ({ entries, paid }) => {
      await client.cancelQueries({ queryKey });
      const ids = new Set(entries.map(({ id }) => id));
      client.setQueryData<MonthView>(queryKey, (view) => view && withPaid(view, ids, paid));
    },
    onError: (error) => toast(describe(error), true),
    onSettled: refresh,
  });
  return mutate;
}
