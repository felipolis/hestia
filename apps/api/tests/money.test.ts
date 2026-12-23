import type { CreateEntryInput, Entry, HomeSetup, MonthView, Series } from '@hestia/contracts';
import { addMonths, monthOf, today } from '@hestia/money';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Browser, Hestia } from './support/hestia.js';

const now = monthOf(today());
const next = (months: number) => addMonths(now, months);

let hestia: Hestia;
let marina: Browser;
let people = 0;

beforeAll(async () => {
  hestia = await Hestia.start();
  marina = await hestia.newPerson('marina@example.com');
});
afterAll(() => hestia.stop());

const newPerson = () => hestia.newPerson(`person-${people++}@example.com`);

function entry(changes: Partial<CreateEntryInput> = {}): CreateEntryInput {
  return {
    direction: 'expense',
    description: 'Conta',
    amount: 10000,
    month: now,
    date: null,
    categoryId: null,
    paymentMethodId: null,
    note: '',
    paid: false,
    repeat: { kind: 'once' },
    ...changes,
  };
}
const add = async (browser: Browser, changes: Partial<CreateEntryInput>) => {
  const answer = await browser.post<{ id: string }>('/entries', entry(changes));
  expect(answer.status, JSON.stringify(answer.body)).toBe(201);
  return answer.body.id;
};
const month = async (browser: Browser, which = now) =>
  (await browser.get<MonthView>(`/months/${which}`)).body;

describe('month', () => {
  it('carries the balance and tells expected from current', async () => {
    const browser = await newPerson();
    await browser.put('/setup', { openingBalance: 50000 });
    await add(browser, { direction: 'income', amount: 520000, month: next(-1), paid: true });
    await add(browser, { amount: 435050, month: next(-1), paid: true });
    await add(browser, { amount: 20000 });
    const { balance } = await month(browser);
    expect(balance).toMatchObject({
      expense: 20000,
      result: -20000,
      expectedBalance: 50000 + 520000 - 435050 - 20000,
      currentBalance: 50000 + 520000 - 435050,
    });
  });

  it('refuses what the database could not keep', async () => {
    const browser = await newPerson();
    for (const changes of [{ description: 'a\0b' }, { note: '\0' }, { date: '0000-01-01' }]) {
      expect((await browser.post('/entries', entry(changes))).status).toBe(400);
    }
  });

  it('refuses what is not money or not a month', async () => {
    for (const changes of [
      { amount: -1 },
      { amount: 1.5 },
      { amount: 1e12 },
      { month: '2026-13' },
      { month: next(25) },
      { date: '2026-02-30' },
      { description: '   ' },
    ]) {
      const answer = await marina.post('/entries', entry(changes));
      expect(answer.status, JSON.stringify(changes)).toBe(400);
    }
  });
});

describe('what repeats', () => {
  it('writes the months ahead and changes only the ones asked', async () => {
    const browser = await newPerson();
    const id = await add(browser, {
      paid: true,
      repeat: { kind: 'monthly', variable: false, until: null },
    });
    const [later] = (await month(browser, next(3))).entries;
    const { direction: _, repeat: __, ...fields } = entry({ month: next(3), amount: 12000 });
    await browser.put(`/entries/${later?.id}`, { ...fields, scope: 'following' });
    const amounts = await Promise.all(
      [0, 2, 3, 4, 24].map(async (n) => (await month(browser, next(n))).entries[0]?.amount),
    );
    expect(amounts).toEqual([10000, 10000, 12000, 12000, 12000]);

    await browser.delete(`/entries/${later?.id}?scope=following`);
    expect((await month(browser, next(2))).entries).toHaveLength(1);
    expect((await month(browser, next(3))).entries).toHaveLength(0);
    const { body: series } = await browser.get<Series[]>('/series');
    expect(series[0]).toMatchObject({ endMonth: next(2), remainingCount: 2, nextMonth: next(1) });

    await browser.delete(`/entries/${id}?scope=following`);
    expect((await browser.get<Series[]>('/series')).body).toEqual([]);
  });

  it('uses the newest bill as the guess for the next ones', async () => {
    const browser = await newPerson();
    const id = await add(browser, { repeat: { kind: 'monthly', variable: true, until: null } });
    const { direction: _, repeat: __, ...fields } = entry({ amount: 9240 });
    await browser.put(`/entries/${id}`, { ...fields, scope: 'this' });
    const [following] = (await month(browser, next(1))).entries;
    expect(following).toMatchObject({ amount: 9240, estimated: true });
    await browser.patch(`/entries/${following?.id}`, { paid: true });
    expect((await month(browser, next(1))).entries[0]).toMatchObject({ estimated: false });
  });

  it('numbers the installments and splits the total exactly', async () => {
    const browser = await newPerson();
    await add(browser, {
      amount: 10000,
      repeat: { kind: 'installments', count: 3, startAt: 1, amountIs: 'total' },
    });
    const all = await Promise.all([0, 1, 2, 3].map((n) => month(browser, next(n))));
    expect(all.map((view) => view.entries[0]?.amount)).toEqual([3334, 3333, 3333, undefined]);
    expect(all[1]?.entries[0]?.repeat).toMatchObject({ number: 2, count: 3 });
  });

  it('stays whole when changes to the same series arrive together', async () => {
    const browser = await newPerson();
    const id = await add(browser, { repeat: { kind: 'monthly', variable: false, until: null } });
    const { direction: _, repeat: __, ...fields } = entry();
    const answers = await Promise.all(
      [1, 2, 3, 4, 5, 6].map((n) =>
        browser.put(`/entries/${id}`, { ...fields, amount: n * 100, scope: 'following' }),
      ),
    );
    expect(answers.every(({ status }) => status === 204)).toBe(true);
    const amounts = await Promise.all(
      [0, 1, 12, 24].map(async (n) => (await month(browser, next(n))).entries[0]?.amount),
    );
    expect(new Set(amounts).size).toBe(1);
  });

  it('brings back once a year what is yearly, and tells when in the other months', async () => {
    const browser = await newPerson();
    const start = next(1);
    const id = await add(browser, {
      description: 'IPVA',
      month: start,
      date: `${start}-10`,
      repeat: { kind: 'yearly', variable: true },
    });
    const before = await month(browser);
    expect(before.entries).toEqual([]);
    expect(before.balance.expense).toBe(0);
    expect(before.resting).toMatchObject([{ id, month: start, repeat: { kind: 'yearly' } }]);

    const during = await month(browser, start);
    expect(during).toMatchObject({ entries: [{ id, estimated: false }], resting: [] });
    expect((await month(browser, next(2))).resting).toMatchObject([{ month: next(13) }]);
    const again = await month(browser, next(13));
    expect(again.entries).toMatchObject([{ date: `${next(13)}-10`, estimated: true }]);
    // Even the last month in sight knows when it comes back.
    const [farthest] = (await month(browser, next(24))).resting;
    expect(farthest?.month).toBe(next(25));
    const { month: far, description, date, repeat: _, direction: __, ...rest } = farthest as Entry;
    const input = { ...rest, month: far, date, description, amount: 5, scope: 'this' };
    expect((await browser.put(`/entries/${farthest?.id}`, input)).status).toBe(204);

    const [second] = again.entries;
    await browser.delete(`/entries/${second?.id}?scope=following`);
    expect((await month(browser, next(2))).resting).toEqual([]);
    const { body: series } = await browser.get<Series[]>('/series');
    expect(series).toMatchObject([{ kind: 'yearly', endMonth: start, remainingCount: 1 }]);
  });

  it('turns what happened once into something that repeats, or into an income', async () => {
    const browser = await newPerson();
    const id = await add(browser, { description: 'Academia', date: `${now}-10`, paid: true });
    const { direction: _, repeat: __, ...fields } = entry({ description: 'Academia', paid: true });
    const answer = await browser.put(`/entries/${id}`, {
      ...fields,
      date: `${now}-10`,
      scope: 'this',
      repeat: { kind: 'monthly', variable: false, until: null },
    });
    expect(answer.status).toBe(204);
    const { entries } = await month(browser);
    expect(entries).toMatchObject([{ paid: true, repeat: { kind: 'monthly' } }]);
    const ahead = await month(browser, next(3));
    expect(ahead.entries).toMatchObject([{ paid: false, date: `${next(3)}-10` }]);
    // From here on it belongs to its series, and changes by the rules of one.
    const again = { ...fields, scope: 'this', direction: 'income' };
    expect((await browser.put(`/entries/${entries[0]?.id}`, again)).status).toBe(400);

    const wrong = await add(browser, { description: 'Pix da Ana' });
    await browser.put(`/entries/${wrong}`, { ...fields, scope: 'this', direction: 'income' });
    expect((await month(browser)).balance.income).toBe(10000);
  });

  it('moves the day of the next bills when asked', async () => {
    const browser = await newPerson();
    const repeat = { kind: 'monthly', variable: false, until: null } as const;
    await add(browser, { date: `${now}-10`, repeat });
    const [second] = (await month(browser, next(1))).entries;
    const { direction: _, repeat: __, ...fields } = entry({ month: next(1) });
    const input = { ...fields, date: `${next(1)}-15`, scope: 'following' };
    expect((await browser.put(`/entries/${second?.id}`, input)).status).toBe(204);
    const dates = await Promise.all(
      [0, 1, 2, 24].map(async (months) => (await month(browser, next(months))).entries[0]?.date),
    );
    expect(dates).toEqual([`${now}-10`, `${next(1)}-15`, `${next(2)}-15`, `${next(24)}-15`]);
  });

  it('tells which earlier months still have something open, only in the current one', async () => {
    const browser = await newPerson();
    await add(browser, { month: next(-1) });
    await add(browser, { month: next(-1), paid: true });
    await add(browser, { month: next(-3) });
    expect((await month(browser)).unsettled).toEqual([
      { month: next(-1), count: 1 },
      { month: next(-3), count: 1 },
    ]);
    expect((await month(browser, next(1))).unsettled).toEqual([]);
  });

  it('keeps the months already paid when the next ones are deleted', async () => {
    const browser = await newPerson();
    const id = await add(browser, { repeat: { kind: 'monthly', variable: false, until: null } });
    const [ahead] = (await month(browser, next(2))).entries;
    await browser.patch(`/entries/${ahead?.id}`, { paid: true });
    const [following] = (await month(browser, next(1))).entries;
    expect((await browser.delete(`/entries/${following?.id}?scope=following`)).status).toBe(204);
    const counts = await Promise.all(
      [0, 1, 2, 3].map(async (months) => (await month(browser, next(months))).entries.length),
    );
    expect(counts).toEqual([1, 0, 1, 0]);
    expect((await browser.delete(`/entries/${id}?scope=this`)).status).toBe(204);
  });

  it('writes the last month of what ends beyond the forecast, on the right date', async () => {
    const browser = await newPerson();
    // Bought in one month, on the bill of the next.
    await add(browser, {
      date: `${next(-1)}-15`,
      repeat: { kind: 'monthly', variable: false, until: next(24) },
    });
    // As if written a month ago: the last month was still out of reach.
    const last = '(SELECT max(id::text)::uuid FROM series)';
    await hestia.owner.query(`DELETE FROM entries WHERE month = $1 AND series_id = ${last}`, [
      next(24),
    ]);
    await hestia.owner.query(`UPDATE series SET next_occurrence = 24 WHERE id = ${last}`);
    const { extendSeries } = await import('../dist/entries/series-extender.js');
    const { Database } = await import('../dist/database/database.js');
    const worker = new Database(process.env.WORKER_DATABASE_URL ?? '');
    expect(await extendSeries(worker)).toBe(1);
    await worker.destroy();
    const { entries } = await month(browser, next(24));
    expect(entries).toMatchObject([{ date: `${next(23)}-15` }]);
  });

  it('writes the months the forecast reaches, once', async () => {
    const browser = await newPerson();
    await add(browser, {
      date: `${now}-31`.replace(/31$/, '28'),
      repeat: { kind: 'monthly', variable: true, until: null },
    });
    // As if the series had been written five months ago.
    await hestia.owner.query(
      `DELETE FROM entries WHERE month > $1 AND series_id = (SELECT max(id::text)::uuid FROM series)`,
      [next(19)],
    );
    await hestia.owner.query(
      'UPDATE series SET next_occurrence = 20 WHERE id = (SELECT max(id::text)::uuid FROM series)',
    );
    const { extendSeries } = await import('../dist/entries/series-extender.js');
    const { Database } = await import('../dist/database/database.js');
    const worker = new Database(process.env.WORKER_DATABASE_URL ?? '');
    const written = await Promise.all([extendSeries(worker), extendSeries(worker)]);
    await worker.destroy();
    expect(written.reduce((sum, count) => sum + count, 0)).toBe(5);
    const { entries } = await month(browser, next(24));
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ date: `${next(24)}-28`, estimated: true });
  });
});

describe('cards', () => {
  it('pays the whole bill of the month at once', async () => {
    const browser = await newPerson();
    const card = { kind: 'credit_card', name: 'Nubank', color: 'grape', closingDay: 3, dueDay: 10 };
    const { body } = await browser.post<{ id: string }>('/setup/payment-methods', card);
    await add(browser, { paymentMethodId: body.id });
    await add(browser, { paymentMethodId: body.id, month: next(1) });
    await add(browser, {});
    await browser.post(`/months/${now}/bill`, { paymentMethodId: body.id, paid: true });
    expect((await month(browser)).balance.paidExpense).toBe(10000);
    expect((await month(browser, next(1))).balance.paidExpense).toBe(0);
  });

  it('refuses two with the same name', async () => {
    const browser = await newPerson();
    const answer = await browser.post('/setup/payment-methods', {
      kind: 'pix',
      name: 'PIX',
      color: 'teal',
    });
    expect(answer.body.code).toBe('NAME_TAKEN');
  });
});

describe('import', () => {
  it('brings the sheet in, reusing the names it knows', async () => {
    const browser = await newPerson();
    const row = {
      month: '2025-10',
      direction: 'expense',
      description: 'teste',
      amount: 9240,
      paid: true,
    };
    const { body, status } = await browser.post<{ imported: number }>('/import', {
      id: crypto.randomUUID(),
      openingBalance: 64000,
      entries: [
        { ...row, category: 'contas', paymentMethod: 'Boleto' },
        { ...row, category: 'Assinaturas', paymentMethod: 'Crédito Nubank' },
        { ...row, category: 'assinaturas', paymentMethod: 'crédito nubank' },
      ],
    });
    expect(status).toBe(201);
    expect(body.imported).toBe(3);
    const { body: setup } = await browser.get<HomeSetup>('/setup');
    expect(setup.openingBalance).toBe(64000);
    expect(setup.categories.filter(({ name }) => /assinaturas/i.test(name))).toHaveLength(1);
    expect(setup.paymentMethods.map(({ kind }) => kind)).toEqual(['pix', 'boleto', 'credit_card']);
    expect((await month(browser, '2025-10')).balance.expectedBalance).toBe(64000 - 3 * 9240);
  });
});

describe('currency', () => {
  it('changes how the home writes money, and no amount', async () => {
    const browser = await newPerson();
    await add(browser, { amount: 20000 });
    const { balance } = await month(browser);
    expect((await browser.get<HomeSetup>('/setup')).body.currency).toBe('BRL');

    expect((await browser.put('/setup/currency', { currency: 'USD' })).status).toBe(204);
    expect((await browser.put('/setup/currency', { currency: 'XYZ' })).status).toBe(400);
    expect((await browser.get<HomeSetup>('/setup')).body.currency).toBe('USD');
    expect((await month(browser)).balance).toEqual(balance);
    expect((await marina.get<HomeSetup>('/setup')).body.currency).toBe('BRL');
  });
});

describe('what the person arranges', () => {
  it('keeps “Outros” at the end and deletes only what nobody uses', async () => {
    const browser = await newPerson();
    const pets = { direction: 'expense', name: 'Bichos', icon: 'pets', color: 'clay' };
    const { body: category } = await browser.post<{ id: string }>('/setup/categories', pets);
    const { body: setup } = await browser.get<HomeSetup>('/setup');
    expect(setup.categories.at(-1)?.name).toBe('Outros');
    expect(setup.categories.map(({ name }) => name)).toContain('Investimentos');

    const used = await add(browser, { categoryId: category.id });
    const refused = await browser.delete<{ code: string }>(`/setup/categories/${category.id}`);
    expect(refused).toMatchObject({ status: 409, body: { code: 'IN_USE' } });
    await browser.delete(`/entries/${used}?scope=this`);
    expect((await marina.delete(`/setup/categories/${category.id}`)).status).toBe(404);
    expect((await browser.delete(`/setup/categories/${category.id}`)).status).toBe(204);

    const [method] = setup.paymentMethods;
    expect((await browser.delete(`/setup/payment-methods/${method?.id}`)).status).toBe(204);
  });
});

describe('import sent again', () => {
  const sheet = {
    openingBalance: null,
    entries: [
      {
        month: '2025-10',
        direction: 'expense',
        description: 'teste',
        amount: 100,
        paid: true,
        category: 'Viagens',
        paymentMethod: 'Cartão novo',
      },
    ],
  };

  it('adds it once, even when the copies arrive together', async () => {
    const browser = await newPerson();
    const input = { ...sheet, id: crypto.randomUUID() };
    const answers = await Promise.all([1, 2, 3].map(() => browser.post('/import', input)));
    expect(answers.map(({ status }) => status)).toEqual([201, 201, 201]);
    expect((await month(browser, '2025-10')).entries).toHaveLength(1);
  });

  it('refuses a balance that does not fit', async () => {
    const browser = await newPerson();
    const input = { ...sheet, id: crypto.randomUUID(), openingBalance: Number.MAX_SAFE_INTEGER };
    expect((await browser.post('/import', input)).status).toBe(400);
  });
});

describe('homes are apart', () => {
  it('hides everything of one person from another', async () => {
    const id = await add(marina, { description: 'Segredo' });
    const { body: setup } = await marina.get<HomeSetup>('/setup');
    const stranger = await newPerson();
    const { direction: _, repeat: __, ...fields } = entry();
    expect((await stranger.patch(`/entries/${id}`, { paid: true })).status).toBe(404);
    expect((await stranger.put(`/entries/${id}`, { ...fields, scope: 'this' })).status).toBe(404);
    expect((await stranger.delete(`/entries/${id}?scope=this`)).status).toBe(404);
    expect((await month(stranger)).entries).toEqual([]);
    const borrowed = [
      { categoryId: setup.categories[0]?.id ?? null },
      { paymentMethodId: setup.paymentMethods[0]?.id ?? null },
    ];
    for (const changes of borrowed) {
      expect((await stranger.post('/entries', entry(changes))).status).toBe(404);
    }
    expect((await month(marina)).entries.some(({ description }) => description === 'Segredo')).toBe(
      true,
    );
  });

  it('is kept by the database itself, even for a query without a filter', async () => {
    const app = new pg.Client(process.env.APP_DATABASE_URL);
    await app.connect();
    const count = async (table: string) =>
      (await app.query(`SELECT count(*)::int AS n FROM ${table}`)).rows[0].n;
    for (const table of [
      'homes',
      'home_members',
      'categories',
      'payment_methods',
      'series',
      'entries',
    ]) {
      expect(await count(table), table).toBe(0);
    }
    const { rows } = await hestia.owner.query(
      `SELECT id FROM users WHERE email = 'marina@example.com'`,
    );
    await app.query(`SELECT set_config('app.user_id', $1, false)`, [rows[0].id]);
    expect(await count('homes')).toBe(1);
    const other = await hestia.owner.query('SELECT id FROM homes ORDER BY id DESC LIMIT 1');
    await expect(
      app.query(
        `INSERT INTO entries (home_id, direction, description, amount, month)
         VALUES ($1, 'expense', 'x', 1, '2026-12')`,
        [other.rows[0].id],
      ),
    ).rejects.toThrow('row-level security');
    await expect(
      app.query('INSERT INTO home_members (home_id, user_id) VALUES ($1, $2)', [
        other.rows[0].id,
        rows[0].id,
      ]),
    ).rejects.toThrow('permission denied');
    await app.end();
  });
});
