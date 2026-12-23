import { describe, expect, it } from 'vitest';
import { readSpreadsheet, type Tab } from './read-spreadsheet';

const COLUMNS = 'ABCDEFGHIJKLMNOPQRST';

/** Builds a tab from its cells, by the address each one has in the sheet. */
function tab(sheet: string, cells: Record<string, string | number | boolean>): Tab {
  const data: Tab['data'] = Array.from({ length: 48 }, () => Array(20).fill(null));
  for (const [address, value] of Object.entries(cells)) {
    const row = data[Number(address.slice(1)) - 1];
    if (row) row[COLUMNS.indexOf(address.charAt(0))] = value;
  }
  return { sheet, data };
}

/** The same places as in the spreadsheet that Hestia replaces. */
const october = {
  ...{ B2: 'Outubro', D2: 2025 },
  ...{ B6: 'SALDO TOTAL', B7: 1489.5, F6: 'ENTRADAS', F7: 5200 },
  ...{ B11: 'SALDO DO MÊS', B12: 849.5, F11: 'SAÍDAS', F12: 4350.5 },
  ...{ B17: 'ENTRADAS', H17: 'SAÍDAS', N17: 'DESPESAS' },
  ...{ P18: 'PAGO?', Q18: 'RECONRRÊNCIA', R18: 'TIPO', S18: 'CATEGORIA', T18: 'VALOR' },
  ...{ B19: 'Salário', F19: 5200, H19: 'Despesas', L19: 4350.5 },
  ...{ N19: 'Luz', P19: true, Q19: '🔄 📈', R19: 'Boleto', S19: 'Contas', T19: 92.4 },
  ...{ B24: 'TOTAL', F24: 5200, H24: 'TOTAL', L24: 4350.5 },
  ...{ N25: 'Música', P25: true, Q25: '🔄', R25: 'Crédito Nubank', S25: 'Lazer', T25: 'R$ 21,90' },
  ...{ N33: 'Curso', Q33: '12/2026', T33: '-' },
  ...{ N42: 'Presente', P42: false, Q42: '-', S42: 'Lazer', T42: 250 },
};

describe('readSpreadsheet', () => {
  it('reads incomes, expenses and the balance from before', () => {
    const [month, ...others] = readSpreadsheet([tab('10/2025', october)]);
    expect(others).toEqual([]);
    expect(month?.month).toBe('2025-10');
    expect(month?.openingBalance).toBe(64000);
    expect(
      month?.entries.map((entry) => [entry.direction, entry.description, entry.amount, entry.paid]),
    ).toEqual([
      ['income', 'Salário', 520000, true],
      ['expense', 'Luz', 9240, true],
      ['expense', 'Música', 2190, true],
      ['expense', 'Presente', 25000, false],
    ]);
    expect(month?.entries[2]).toMatchObject({ category: 'Lazer', paymentMethod: 'Crédito Nubank' });
  });

  it('reads a sheet in English', () => {
    const [month] = readSpreadsheet([
      tab('Sheet1', {
        ...{ B2: 'October', D2: 2025 },
        ...{ B6: 'TOTAL BALANCE', B7: 1500, B11: 'MONTH BALANCE', B12: 500 },
        ...{ B17: 'INCOME', N17: 'EXPENSES' },
        ...{ P18: 'PAID?', R18: 'TYPE', S18: 'CATEGORY', T18: 'AMOUNT' },
        ...{ B19: 'Salary', F19: 5200 },
        ...{ N19: 'Electricity', P19: true, R19: 'Pix', S19: 'Bills', T19: 'R$ 1,092.40' },
      }),
    ]);
    expect(month).toMatchObject({
      ...{ month: '2025-10', openingBalance: 100000 },
      entries: [
        { direction: 'income', description: 'Salary', amount: 520000 },
        { description: 'Electricity', amount: 109240, paid: true, category: 'Bills' },
      ],
    });
  });

  it('knows the month whatever became of the slash, or from the title', () => {
    const names = ['01-2026', '02_2026', '032026', '4/2026', 'Página1'];
    const months = readSpreadsheet(names.map((name) => tab(name, october)));
    expect(months.map(({ month }) => month)).toEqual([
      '2025-10',
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
    ]);
  });

  it('leaves out tabs that are not months', () => {
    expect(readSpreadsheet([tab('Resumo', { A1: 'Anotações' }), tab('01/2026', {})])).toEqual([]);
  });
});
