import { expect, test } from '@playwright/test';
import { newEmail, signUp, toComeAlive, watchProblems } from './support/hestia';

test('adds two in a row, makes one repeat later and matches the bank', async ({ page }) => {
  const problems = watchProblems(page);
  await signUp(page, newEmail());
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Abrir meu mês' }).click();
  await expect(page).toHaveURL(/\/month/);
  await toComeAlive(page.getByRole('button', { name: 'Entrada', exact: true }));

  // With no description, it goes by the category.
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Lançar', exact: true }).first().click();
  await dialog.getByLabel('Valor').fill('30000');
  await dialog.getByText('Investimentos').click();
  await dialog.getByRole('button', { name: 'Salvar e lançar outro' }).click();
  await expect(dialog.getByLabel('Valor')).toHaveValue('0,00');
  await dialog.getByLabel('Valor').fill('5000');
  await dialog.getByText('Outros', { exact: true }).click();
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: 'Editar Outros' })).toBeVisible();

  await page.getByRole('button', { name: 'Editar Investimentos' }).click();
  await dialog.getByText('Todo mês').click();
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.goto('/repeats');
  const again = page.getByRole('button', { name: 'Editar Investimentos' });
  await toComeAlive(again);
  await again.click();
  await expect(dialog.getByLabel('Valor')).toHaveValue('300,00');
  await dialog.getByRole('button', { name: 'Fechar' }).click();

  await page.goto('/month');
  const adjust = page.getByRole('button', { name: 'Não bate com o banco?' });
  await toComeAlive(adjust);
  await adjust.click();
  await dialog.getByLabel('Quanto tem na conta agora?').fill('123456');
  await dialog.getByRole('button', { name: 'Acertar' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('region', { name: 'Saldo do mês' })).toContainText('1.234,56');
  expect(problems).toEqual([]);
});
