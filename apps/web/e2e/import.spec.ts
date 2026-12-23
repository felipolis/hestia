import { expect, type FileChooser, type Page, test } from '@playwright/test';
import { newEmail, signUp, watchProblems } from './support/hestia';
import { spreadsheet } from './support/spreadsheet';

const month = (light: number, total: number) => ({
  ...{ B6: 'SALDO TOTAL', B7: total, B11: 'SALDO DO MÊS', B12: 1000 - light },
  ...{ B17: 'ENTRADAS', H17: 'SAÍDAS', N17: 'DESPESAS' },
  ...{ P18: 'PAGO?', Q18: 'RECORRÊNCIA', R18: 'TIPO', S18: 'CATEGORIA', T18: 'VALOR' },
  ...{ B19: 'Salário', F19: 1000 },
  ...{ N19: 'Luz', P19: true, R19: 'Crédito Itaú', S19: 'Contas', T19: light },
  ...{ B24: 'TOTAL', F24: 1000 },
});

/** Through the button, as a person does: it only answers once the page is ready. */
async function chooseFile(page: Page, file: Parameters<FileChooser['setFiles']>[0]): Promise<void> {
  await expect(async () => {
    const opened = page.waitForEvent('filechooser', { timeout: 1000 });
    await page.getByRole('button', { name: 'Escolher arquivo' }).click();
    await (await opened).setFiles(file);
  }).toPass();
}

test('brings the months of a spreadsheet', async ({ page }) => {
  const problems = watchProblems(page);
  await signUp(page, newEmail());
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Trazer minha planilha' }).click();
  await expect(page.getByRole('heading', { name: 'Importar planilha' })).toBeVisible();

  const file = {
    name: 'Finanças.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: spreadsheet({ '10/2025': month(92.4, 1207.6), '11/2025': month(90, 2117.6) }),
  };
  await chooseFile(page, file);
  await expect(page.getByText('Outubro de 2025')).toBeVisible();
  await page.getByRole('button', { name: 'Importar 2 meses' }).click();

  await expect(page).toHaveURL(/\/month\/2025-11/);
  await expect(page.getByRole('region', { name: 'Saldo do mês' })).toContainText('2.117,60');
  await expect(page.getByRole('listitem').filter({ hasText: 'Luz' })).toContainText('Contas');

  // A second time, the months already here come unchecked.
  await page.goto('/settings/import');
  await chooseFile(page, file);
  await expect(page.getByText('Este mês já tem lançamentos').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Importar 0 meses' })).toBeDisabled();
  expect(problems).toEqual([]);
});
