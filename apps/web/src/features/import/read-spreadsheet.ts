import { type ImportInput, LOCALES } from '@hestia/contracts';
import { type Cents, type Month, parseCents } from '@hestia/money';
import { DATE_FORMATS } from '@/i18n/format';

type Cell = string | number | boolean | Date | null;
export interface Tab {
  sheet: string;
  data: Cell[][];
}
type ImportedEntry = ImportInput['entries'][number];
export interface ImportedMonth {
  month: Month;
  entries: ImportedEntry[];
  /** What there was before this month, when the sheet shows both balances. */
  openingBalance: Cents | null;
}
interface Place {
  row: number;
  column: number;
}

/** What each thing may be called in the sheet, in any of our languages. */
const NAMES = {
  paid: ['pago', 'paid'],
  amount: ['valor', 'amount'],
  type: ['tipo', 'type'],
  category: ['categoria', 'category'],
  expenses: ['despesas', 'expenses'],
  income: ['entradas', 'income'],
  totalBalance: ['saldo total', 'total balance'],
  monthBalance: ['saldo do mes', 'month balance'],
  yes: ['true', 'verdadeiro'],
};
const MONTH_NUMBERS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'));

const plain = (cell: Cell | undefined) =>
  typeof cell === 'string'
    ? cell
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .trim()
        .toLowerCase()
    : '';

const isPaidHeader = (name: string) => NAMES.paid.some((paid) => name.startsWith(paid));

/** Finds the months of a spreadsheet with one tab for each, like the one Hestia was born from. */
export function readSpreadsheet(tabs: Tab[]): ImportedMonth[] {
  const months = tabs.flatMap(({ sheet, data }) => {
    const month = monthOfTab(sheet, data);
    const entries = month ? readMonth(month, data) : [];
    return month && entries.length > 0
      ? [{ month, entries, openingBalance: readOpeningBalance(data) }]
      : [];
  });
  return months.sort((a, b) => a.month.localeCompare(b.month));
}

/** The month is in the name of the tab ("10/2025") or, failing that, in its title. */
function monthOfTab(name: string, data: Cell[][]): Month | null {
  const named = /^\s*(0?[1-9]|1[0-2])\D{0,3}(20\d{2})\s*$/.exec(name);
  if (named) return `${named[2]}-${named[1]?.padStart(2, '0')}`;
  const title = data.slice(0, 5).flat();
  const year = title.map(String).find((cell) => /^20\d{2}$/.test(cell.trim()));
  const number = MONTH_NUMBERS.find((candidate) =>
    LOCALES.some((locale) => {
      const name = plain(DATE_FORMATS[locale].monthName(`2000-${candidate}`));
      return title.some((cell) => plain(cell) === name);
    }),
  );
  return year && number ? `${year.trim()}-${number}` : null;
}

function find(data: Cell[][], names: string[], { before = data.length } = {}): Place | null {
  let found: Place | null = null;
  // The last one before the limit: the summary on top repeats the names of the lists below it.
  for (const [row, cells] of data.slice(0, before).entries()) {
    const column = cells.findIndex((cell) => names.includes(plain(cell)));
    if (column >= 0) found = { row, column };
  }
  return found;
}

function toCents(cell: Cell | undefined): Cents | null {
  if (typeof cell === 'number') return Math.round(cell * 100);
  return typeof cell === 'string' ? parseCents(cell) : null;
}

/** The first text of a stretch of the row, where merged cells leave the others empty. */
function firstText(cells: Cell[], from: number, to: number): string | null {
  const cell = cells.slice(from, to).find((each) => each !== null && String(each).trim() !== '');
  return cell === undefined || cell === null ? null : String(cell).trim().slice(0, 80);
}

function readMonth(month: Month, data: Cell[][]): ImportedEntry[] {
  const header = data.findIndex((cells) => {
    const names = cells.map(plain);
    return names.some((name) => NAMES.amount.includes(name)) && names.some(isPaidHeader);
  });
  if (header < 0) return [];
  return [...readIncomes(month, data, header), ...readExpenses(month, data, header)];
}

function readExpenses(month: Month, data: Cell[][], header: number): ImportedEntry[] {
  const names = (data[header] ?? []).map(plain);
  const paidColumn = names.findIndex(isPaidHeader);
  const columnOf = (known: string[]) => names.findIndex((name) => known.includes(name));
  const typeColumn = columnOf(NAMES.type);
  const categoryColumn = columnOf(NAMES.category);
  const amountColumn = columnOf(NAMES.amount);
  const title = find(data, NAMES.expenses, { before: header });
  const firstColumn =
    title && title.column < paidColumn ? title.column : Math.max(0, paidColumn - 2);
  const label = (cells: Cell[], column: number) =>
    column < 0 ? null : (firstText(cells, column, column + 1)?.slice(0, 40) ?? null);

  return data.slice(header + 1).flatMap((cells): ImportedEntry[] => {
    const description = firstText(cells, firstColumn, paidColumn);
    const amount = toCents(cells[amountColumn]);
    if (!description || !amount || amount < 0 || plain(description) === 'total') return [];
    return [
      {
        month,
        direction: 'expense',
        description,
        amount,
        paid: cells[paidColumn] === true || NAMES.yes.includes(plain(cells[paidColumn])),
        category: label(cells, categoryColumn),
        paymentMethod: label(cells, typeColumn),
      },
    ];
  });
}

function readIncomes(month: Month, data: Cell[][], header: number): ImportedEntry[] {
  const title = find(data, NAMES.income, { before: header + 1 });
  if (!title) return [];
  const neighbor = (data[title.row] ?? []).findIndex(
    (cell, column) => column > title.column && plain(cell) !== '',
  );
  const end = neighbor < 0 ? title.column + 6 : neighbor;
  const entries: ImportedEntry[] = [];
  for (const cells of data.slice(title.row + 1)) {
    const description = firstText(cells, title.column, title.column + 1);
    if (plain(description) === 'total') break;
    const amount = cells
      .slice(title.column + 1, end)
      .map(toCents)
      .find((cents) => cents !== null);
    if (!description || !amount || amount < 0) continue;
    const category = description.slice(0, 40);
    entries.push({
      month,
      direction: 'income',
      description,
      amount,
      paid: true,
      category,
      paymentMethod: null,
    });
  }
  return entries;
}

/** The number written below a title of the summary. */
function readFigure(data: Cell[][], names: string[]): Cents | null {
  const title = find(data, names);
  if (!title) return null;
  for (const cells of data.slice(title.row + 1, title.row + 5)) {
    const cents = toCents(cells[title.column]);
    if (cents !== null) return cents;
  }
  return null;
}

function readOpeningBalance(data: Cell[][]): Cents | null {
  const [total, ofMonth] = [
    readFigure(data, NAMES.totalBalance),
    readFigure(data, NAMES.monthBalance),
  ];
  return total === null || ofMonth === null ? null : total - ofMonth;
}
