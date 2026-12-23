import { expect, test } from '@playwright/test';
import { newEmail, PASSWORD, readCode, toComeAlive, watchProblems } from './support/hestia';

test.use({ locale: 'en-US' });

test('speaks the language and counts in the currency the person chooses', async ({ page }) => {
  const problems = watchProblems(page);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('Hestia: your money, month by month');

  // A visitor changes it, and the choice stays for the next page.
  const portuguese = page.getByRole('button', { name: 'Português' });
  await toComeAlive(portuguese);
  await portuguese.click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await page.goto('/sign-up');
  const english = page.getByRole('button', { name: 'English' });
  await toComeAlive(english);
  await english.click();
  await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();

  const email = newEmail();
  await page.getByLabel('What should we call you?').fill('Marina');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByText('I have read').click({ position: { x: 5, y: 5 } });
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Use at least 15 characters')).toBeVisible();
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByLabel('Code').fill(await readCode(email, 'is your Hestia code'));

  const next = page.getByRole('button', { name: 'Continue' });
  await toComeAlive(next);
  await page.getByLabel('All your accounts together').fill('123456');
  await expect(page.getByLabel('All your accounts together')).toHaveValue('1,234.56');
  await expect(page.getByRole('radio', { name: 'Dollar ($)' })).toBeChecked();
  await next.click();
  await next.click();
  await page.getByRole('button', { name: 'Open my month' }).click();
  await expect(page.getByRole('region', { name: 'Month balance' })).toContainText('$1,234.56');

  // Signed in, the account keeps it.
  await page.goto('/settings');
  await toComeAlive(page.getByRole('button', { name: 'Sign out', exact: true }));
  await page.getByText('Português', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeVisible();
  await page.context().clearCookies({ name: 'hestia-locale' });
  await page.goto('/month');
  await expect(page.getByRole('region', { name: 'Saldo do mês' })).toContainText(/US\$\s1\.234,56/);

  // The currency is another choice, and the amount stays the same.
  await page.goto('/settings');
  await toComeAlive(page.getByRole('button', { name: 'Sair', exact: true }));
  const kept = page.waitForResponse((answer) => answer.url().endsWith('/setup/currency'));
  await page.getByText('Real (R$)', { exact: true }).click();
  expect((await kept).status()).toBe(204);
  await page.goto('/month');
  await expect(page.getByRole('region', { name: 'Saldo do mês' })).toContainText(/R\$\s1\.234,56/);
  expect(problems).toEqual([]);
});
