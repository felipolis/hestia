import { createHmac, randomUUID } from 'node:crypto';
import { expect, type Locator, type Page } from '@playwright/test';

const MAILPIT = 'http://127.0.0.1:4925/api/v1';
export const PASSWORD = 'uma varanda cheia de plantas';

export const newEmail = () => `${randomUUID()}@example.com`;

interface MailpitSearch {
  messages: { ID: string; Subject: string }[];
}

/** The code of the last message sent to someone, waiting for the worker to deliver it. */
export async function readCode(email: string, subject: string): Promise<string> {
  let code: string | undefined;
  await expect(async () => {
    const answer = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${email}`)}`);
    const { messages } = (await answer.json()) as MailpitSearch;
    code = messages.find((each) => each.Subject.includes(subject))?.Subject.match(/\d{6}/)?.[0];
    expect(code).toBeDefined();
  }).toPass({ timeout: 20_000 });
  return code ?? '';
}

/** What an authenticator app shows for a secret, `ahead` turns of 30 seconds from now. */
export function authenticatorCode(secret: string, ahead = 0): string {
  const bits = [...secret.replaceAll(' ', '')]
    .map((letter) =>
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(letter).toString(2).padStart(5, '0'),
    )
    .join('');
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + ahead));
  const digest = createHmac('sha1', key).update(counter).digest();
  const number = digest.readUInt32BE(digest.readUInt8(19) & 15) & 0x7fffffff;
  return String(number % 1_000_000).padStart(6, '0');
}

/** Waits until React answers for what the server drew: a click before that is lost. */
export async function toComeAlive(element: Locator): Promise<void> {
  await expect(async () => {
    const keys = await element.evaluate((node) => Object.keys(node));
    expect(keys.some((key) => key.startsWith('__reactProps'))).toBe(true);
  }).toPass({ timeout: 20_000 });
}

/** Creates an account through the screens and stops at the first question of the welcome. */
export async function signUp(page: Page, email: string): Promise<void> {
  await page.goto('/sign-up');
  await page.getByLabel('Como podemos te chamar?').fill('Marina');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(PASSWORD);
  await page.getByText('Li e aceito').click({ position: { x: 5, y: 5 } });
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Confira seu e-mail' })).toBeVisible();
  await page.getByLabel('Código').fill(await readCode(email, 'código'));
  await expect(page.getByRole('heading', { name: 'Eu sou o Brasa' })).toBeVisible();
  await toComeAlive(page.getByRole('button', { name: 'Continuar' }));
}

/** Collects what the page complains about: broken rules of the page's policy, errors of the code. */
export function watchProblems(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    // The browser logs every refusal of the API, which the tests ask for on purpose.
    if (message.type() === 'error' && !/status of 4\d\d/.test(message.text())) {
      problems.push(message.text());
    }
  });
  return problems;
}
