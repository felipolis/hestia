import { expect, test } from '@playwright/test';
import {
  authenticatorCode,
  newEmail,
  PASSWORD,
  readCode,
  signUp,
  watchProblems,
} from './support/hestia';

test('authenticator and passkey protect the way in', async ({ page, browser }) => {
  const problems = watchProblems(page);
  const email = newEmail();
  await signUp(page, email);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Abrir meu mês' }).click();
  await expect(page).toHaveURL(/\/month/);

  // A device that never came here is asked for the code sent by e-mail.
  const stranger = await browser.newContext({ locale: 'pt-BR' });
  const other = await stranger.newPage();
  const signIn = async () => {
    await other.goto('/sign-in');
    await other.getByLabel('E-mail').fill(email);
    await other.getByLabel('Senha', { exact: true }).fill(PASSWORD);
    await other.getByRole('button', { name: 'Entrar', exact: true }).click();
  };
  await signIn();
  await other.getByLabel('Código').fill(await readCode(email, 'para entrar'));
  await expect(other).toHaveURL(/\/month/);

  await page.goto('/settings');
  await page.getByRole('button', { name: 'Ligar' }).click();
  const dialog = page.getByRole('dialog');
  const secret = (await dialog.locator('code').textContent()) ?? '';
  await dialog.getByLabel('Código que apareceu').fill(authenticatorCode(secret));
  await expect(page.getByRole('heading', { name: 'Guarde estes códigos' })).toBeVisible();
  const recoveryCode = (await dialog.getByRole('listitem').first().textContent()) ?? '';
  await page.getByRole('button', { name: 'Já guardei' }).click();

  // From now on the app is asked for on every device, known or not.
  await other.context().clearCookies({ name: 'hestia-session' });
  await signIn();
  await other.getByLabel('Código').fill(authenticatorCode(secret, 1));
  await expect(other).toHaveURL(/\/month/);
  await other.context().clearCookies({ name: 'hestia-session' });
  await signIn();
  await other.getByRole('button', { name: 'Estou sem o aplicativo' }).click();
  await other.getByLabel('Código de recuperação').fill(recoveryCode);
  await other.getByRole('button', { name: 'Confirmar' }).click();
  await expect(other).toHaveURL(/\/month/);

  const device = await page.context().newCDPSession(page);
  await device.send('WebAuthn.enable');
  await device.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await page.getByLabel('Nome da passkey').fill('Notebook');
  await page.getByRole('button', { name: 'Criar passkey' }).click();
  await expect(page.getByText('Ainda não usada')).toBeVisible();

  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page).toHaveURL('/');
  await page.goto('/sign-in');
  await page.getByRole('button', { name: 'Entrar com passkey' }).click();
  await expect(page).toHaveURL(/\/month/);

  // Deleting the account asks who is there, then closes every door.
  await page.goto('/settings');
  await expect(page.getByText(/Usada em/)).toBeVisible();
  await page.getByRole('button', { name: 'Apagar', exact: true }).click();
  await page.getByRole('button', { name: 'Apagar tudo' }).click();
  await expect(page).toHaveURL('/');
  await other.goto('/month');
  await expect(other).toHaveURL(/\/sign-in/);
  await stranger.close();
  expect(problems).toEqual([]);
});
