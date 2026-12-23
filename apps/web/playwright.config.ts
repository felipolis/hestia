import { defineConfig } from '@playwright/test';

const SITE = 'http://localhost:4900';
const somewhere = () => Math.floor(Math.random() * 256);

/** Runs against `pnpm dev`: starts it when it is not already up. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    baseURL: SITE,
    channel: 'msedge',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
    // Each run comes from its own address: the limits per address do not add up between them.
    extraHTTPHeaders: { 'x-forwarded-for': `10.${somewhere()}.${somewhere()}.${somewhere()}` },
  },
  webServer: {
    command: 'pnpm --dir ../.. dev',
    url: SITE,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
