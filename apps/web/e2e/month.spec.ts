import { expect, test } from '@playwright/test';
import { newEmail, signUp, toComeAlive, watchProblems } from './support/hestia';

test('from the first visit to a month with income, bills and a paid credit card', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await signUp(page, newEmail());

  const opening = page.getByLabel('Somando suas contas');
  await opening.pressSequentially('-100000');
  await expect(opening).toHaveValue('-1.000,00');
  await opening.fill('100000');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Adicionar cartão' }).click();
  const card = page.getByRole('dialog');
  await card.getByLabel('Nome').fill('Nubank');
  await card.getByRole('button', { name: 'Salvar' }).click();
  await expect(card).toBeHidden();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Abrir meu mês' }).click();
  await expect(page).toHaveURL(/\/month/);
  await toComeAlive(page.getByRole('button', { name: 'Entrada', exact: true }));

  const hearth = page.getByRole('region', { name: 'Saldo do mês' });
  await expect(hearth).toContainText('1.000,00');

  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Entrada', exact: true }).click();
  await dialog.getByLabel('Valor').fill('500000');
  await dialog.getByLabel('O que foi?').fill('Salário');
  await dialog.getByRole('button', { name: /Conta no mês de/ }).click();
  await expect(page.getByRole('option', { selected: true })).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('option')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(hearth).toContainText('6.000,00');

  await page.getByRole('button', { name: 'Lançar', exact: true }).first().click();
  await dialog.getByLabel('Valor').fill('120000');
  await dialog.getByLabel('O que foi?').fill('Notebook');
  await dialog.getByText('Nubank').click();
  await dialog.getByText('Parcelado').click();
  await dialog.getByRole('button', { name: /Parcelas/ }).click();
  await page.getByRole('option', { name: '3', exact: true }).click();
  await expect(page.getByText('3 vezes de R$ 400,00')).toBeVisible();
  await expect(page.getByRole('option')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(dialog).toBeHidden();

  // Depending on the day, the purchase falls in this bill or in the next one.
  const row = page.getByRole('listitem').filter({ hasText: 'Notebook' });
  if (!(await row.isVisible())) await page.getByRole('link', { name: /Próximo mês/ }).click();
  await expect(row).toContainText('1 de 3');
  await row.locator('label').click();
  await expect(page.getByRole('checkbox', { name: 'Pago: Notebook' })).toBeChecked();

  await page.getByRole('link', { name: /Próximo mês/ }).click();
  await expect(row).toContainText('2 de 3');
  await page.getByRole('button', { name: 'Editar Notebook' }).click();
  await dialog.getByRole('button', { name: 'Apagar' }).click();
  await page.getByRole('button', { name: 'Este e os próximos' }).click();
  await expect(row).toBeHidden();
  expect(problems).toEqual([]);
});
