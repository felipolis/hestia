import { expect, test } from '@playwright/test';
import { newEmail, signUp, toComeAlive, watchProblems } from './support/hestia';

test('a yearly bill waits out of the sum and lights up in its month', async ({ page }) => {
  const problems = watchProblems(page);
  await signUp(page, newEmail());
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Abrir meu mês' }).click();
  await expect(page).toHaveURL(/\/month/);
  await toComeAlive(page.getByRole('button', { name: 'Entrada', exact: true }));

  // Three months from now, so that this month and the next ones only announce it.
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Lançar', exact: true }).first().click();
  await dialog.getByLabel('Valor').fill('120000');
  await dialog.getByLabel('O que foi?').fill('IPVA');
  await dialog.getByText('Todo ano').click();
  await dialog.getByRole('button', { name: /Conta no mês de/ }).click();
  const chosen = page.getByRole('option', { selected: true });
  await expect(chosen).toBeInViewport();
  const later = page.locator('[role=option][aria-selected=true] ~ [role=option]').nth(2);
  const name = (await later.innerText()).split(' ')[0] ?? '';
  await later.click();
  await expect(dialog.getByText(`Volta todo ano em ${name}`)).toBeVisible();
  await dialog.getByRole('button', { name: 'Salvar', exact: true }).click();
  await expect(dialog).toBeHidden();

  const yearly = page.getByRole('region', { name: 'Anuais' });
  const hearth = page.getByRole('region', { name: 'Saldo do mês' });
  await expect(yearly.getByRole('listitem')).toContainText(`volta em ${name}`);
  await expect(yearly.getByRole('checkbox')).toHaveCount(0);
  await expect(hearth).not.toContainText('1.200,00');

  await yearly.getByRole('button', { name: /1 esperando/ }).click();
  await expect(yearly.getByRole('listitem')).toBeHidden();

  for (let turn = 0; turn < 3; turn++) {
    const address = page.url();
    await page.getByRole('link', { name: /Próximo mês/ }).click();
    await expect(page).not.toHaveURL(address);
  }
  await expect(page.getByRole('checkbox', { name: 'Pago: IPVA' })).toBeVisible();
  await expect(hearth).toContainText('1.200,00');

  await page.goto('/repeats');
  await expect(page.getByRole('region', { name: 'Sai todo ano' })).toContainText(name);
  expect(problems).toEqual([]);
});
