import type { Category, Entry, PaymentMethod } from '@hestia/contracts';
import type { Cents } from '@hestia/money';
import type { Messages } from '@/i18n/messages';

export const GROUPINGS = ['repeat', 'payment', 'category', 'status'] as const;
export type Grouping = (typeof GROUPINGS)[number];

export type GroupKind = 'variable' | 'fixed' | 'ending' | 'installments' | 'once' | 'yearly';

export interface EntryGroup {
  key: string;
  /** What it is called, unless it is a category or a way to pay, which have names of their own. */
  heading?: keyof Messages['groups'];
  entries: Entry[];
  total: Cents;
  paid: Cents;
  /** Set on the groups by repetition, which have icons of their own. */
  kind?: GroupKind;
  category?: Category;
  method?: PaymentMethod;
}

/** The order of the spreadsheet: what never ends first, what is rarest last. */
const KINDS: GroupKind[] = ['variable', 'fixed', 'ending', 'installments', 'once', 'yearly'];

function kindOf({ repeat }: Entry): GroupKind {
  if (repeat.kind !== 'monthly') return repeat.kind;
  if (repeat.until) return 'ending';
  return repeat.variable ? 'variable' : 'fixed';
}

type Heading = Omit<EntryGroup, 'entries' | 'total' | 'paid'>;

function collect(headings: Heading[], entries: Entry[], keyOf: (entry: Entry) => string) {
  return headings.flatMap((heading): EntryGroup[] => {
    const inside = entries.filter((entry) => keyOf(entry) === heading.key);
    if (inside.length === 0) return [];
    const total = sum(inside);
    return [{ ...heading, entries: inside, total, paid: sum(inside.filter(({ paid }) => paid)) }];
  });
}

export function sum(entries: Entry[]): Cents {
  return entries.reduce((total, { amount }) => total + amount, 0);
}

/** Arranges the entries in the groups of the chosen view; the order inside never changes. */
export function groupEntries(
  entries: Entry[],
  grouping: Grouping,
  { categories, paymentMethods }: { categories: Category[]; paymentMethods: PaymentMethod[] },
): EntryGroup[] {
  switch (grouping) {
    case 'repeat': {
      const headings = KINDS.map((kind) => ({ key: kind, kind, heading: kind }));
      return collect(headings, entries, kindOf);
    }
    case 'payment': {
      const headings = paymentMethods.map((method) => ({ key: method.id, method }));
      return collect(
        [...headings, { key: '', heading: 'noMethod' }],
        entries,
        ({ paymentMethodId }) => paymentMethodId ?? '',
      );
    }
    case 'category': {
      const headings = categories.map((category) => ({ key: category.id, category }));
      const groups = collect(
        [...headings, { key: '', heading: 'noCategory' }],
        entries,
        ({ categoryId }) => categoryId ?? '',
      );
      return groups.sort((a, b) => b.total - a.total);
    }
    case 'status':
      return collect(
        [
          { key: 'open', heading: 'open' },
          { key: 'paid', heading: 'paid' },
        ],
        entries,
        ({ paid }) => (paid ? 'paid' : 'open'),
      );
  }
}
