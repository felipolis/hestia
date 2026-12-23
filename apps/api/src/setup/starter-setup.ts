import {
  type CategoryInput,
  DEFAULT_CURRENCIES,
  type Locale,
  type PaymentMethodInput,
} from '@hestia/contracts';
import { sql } from 'kysely';
import type { HestiaTransaction } from '../database/database.js';

type Starter = Omit<CategoryInput, 'name'> & { name: Record<Locale, string> };
const CATEGORIES: Starter[] = [
  { direction: 'expense', name: { en: 'Bills', 'pt-BR': 'Contas' }, icon: 'light', color: 'honey' },
  { direction: 'expense', name: { en: 'Home', 'pt-BR': 'Casa' }, icon: 'home', color: 'clay' },
  {
    direction: 'expense',
    name: { en: 'Groceries', 'pt-BR': 'Mercado' },
    icon: 'groceries',
    color: 'moss',
  },
  {
    direction: 'expense',
    name: { en: 'Eating out', 'pt-BR': 'Comer fora' },
    icon: 'restaurant',
    color: 'ember',
  },
  { direction: 'expense', name: { en: 'Car', 'pt-BR': 'Carro' }, icon: 'car', color: 'slate' },
  { direction: 'expense', name: { en: 'Health', 'pt-BR': 'Saúde' }, icon: 'health', color: 'teal' },
  { direction: 'expense', name: { en: 'Leisure', 'pt-BR': 'Lazer' }, icon: 'games', color: 'iris' },
  {
    direction: 'expense',
    name: { en: 'Productivity', 'pt-BR': 'Produtividade' },
    icon: 'productivity',
    color: 'sky',
  },
  {
    direction: 'expense',
    name: { en: 'Shopping', 'pt-BR': 'Compras' },
    icon: 'clothes',
    color: 'rose',
  },
  {
    direction: 'expense',
    name: { en: 'Investments', 'pt-BR': 'Investimentos' },
    icon: 'investments',
    color: 'grape',
  },
  { direction: 'expense', name: { en: 'Other', 'pt-BR': 'Outros' }, icon: 'other', color: 'slate' },
  { direction: 'income', name: { en: 'Salary', 'pt-BR': 'Salário' }, icon: 'work', color: 'moss' },
  { direction: 'income', name: { en: 'Bonus', 'pt-BR': '13º' }, icon: 'coins', color: 'honey' },
  {
    direction: 'income',
    name: { en: 'Pix received', 'pt-BR': 'Pix recebido' },
    icon: 'phone',
    color: 'teal',
  },
  { direction: 'income', name: { en: 'Extra', 'pt-BR': 'Extra' }, icon: 'savings', color: 'rose' },
  { direction: 'income', name: { en: 'Other', 'pt-BR': 'Outros' }, icon: 'other', color: 'slate' },
];
const PAYMENT_METHODS: PaymentMethodInput[] = [
  { kind: 'pix', name: 'Pix', color: 'teal' },
  { kind: 'boleto', name: 'Boleto', color: 'slate' },
];

/** The home a new person finds, in their language: a few categories and ways to pay to change. */
export async function addStarterSetup(
  transaction: HestiaTransaction,
  userId: string,
  locale: Locale,
): Promise<void> {
  await sql`SELECT set_config('app.user_id', ${userId}, true)`.execute(transaction);
  const created = await sql<{ id: string }>`SELECT create_home(${userId}) AS id`.execute(
    transaction,
  );
  const home_id = created.rows[0]?.id;
  if (!home_id) throw new Error('create_home returned nothing');
  await transaction
    .updateTable('homes')
    .set({ currency: DEFAULT_CURRENCIES[locale] })
    .where('id', '=', home_id)
    .execute();
  await transaction
    .insertInto('categories')
    .values(CATEGORIES.map(({ name, ...rest }) => ({ home_id, name: name[locale], ...rest })))
    .execute();
  await transaction
    .insertInto('payment_methods')
    .values(PAYMENT_METHODS.map(({ kind, name, color }) => ({ home_id, kind, name, color })))
    .execute();
}
