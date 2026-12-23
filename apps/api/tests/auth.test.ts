import { createHmac } from 'node:crypto';
import type { AuthenticatorSetup, HomeSetup, Me, SignInResult, Ticket } from '@hestia/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type Browser, Hestia, PASSWORD } from './support/hestia.js';

let hestia: Hestia;
beforeAll(async () => {
  hestia = await Hestia.start();
});
afterAll(() => hestia.stop());
beforeEach(() => hestia.owner.query('DELETE FROM rate_limits'));

type SecondStep = Extract<SignInResult, { status: 'second-step' }>;

/** What an authenticator app does, written apart from the code under test. */
function appCode(secret: string, stepsAhead = 0): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret].map((c) => alphabet.indexOf(c).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeUInt32BE(Math.floor(Date.now() / 30_000) + stepsAhead, 4);
  const digest = createHmac('sha1', key).update(counter).digest();
  const offset = (digest.at(-1) ?? 0) & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1e6).padStart(6, '0');
}

async function withAuthenticator(email: string) {
  const browser = await hestia.newPerson(email);
  const { body: setup } = await browser.post<AuthenticatorSetup>('/account/authenticator');
  const { body, status } = await browser.post<{ codes: string[] }>('/account/authenticator/code', {
    code: appCode(setup.secret, -1),
  });
  expect(status).toBe(201);
  return { browser, secret: setup.secret, recoveryCodes: body.codes };
}

const signIn = (browser: Browser, email: string, password = PASSWORD) =>
  browser.post<SecondStep>('/auth/sign-in', { email, password });

describe('sign-up', () => {
  it('creates the account only after the code', async () => {
    const browser = hestia.browser();
    const input = {
      name: 'Ana',
      email: 'ANA@example.com',
      password: PASSWORD,
      acceptedTerms: true,
    };
    const { body } = await browser.post<Ticket>('/auth/sign-up', input);
    const code = await hestia.codeSentTo('ana@example.com');
    const before = await hestia.owner.query(`SELECT FROM users WHERE email = 'ana@example.com'`);
    expect(before.rowCount).toBe(0);
    expect((await browser.get('/account')).status).toBe(401);

    expect((await browser.post('/auth/sign-up/code', { ...body, code })).status).toBe(201);
    const { body: me } = await browser.get<Me>('/account');
    expect(me).toMatchObject({ name: 'Ana', email: 'ana@example.com', onboarded: false });
  });

  it('answers the same for an e-mail that already has an account', async () => {
    await hestia.newPerson('taken@example.com');
    const input = {
      name: 'X',
      email: 'taken@example.com',
      password: PASSWORD,
      acceptedTerms: true,
    };
    const answer = await hestia.browser().post<Ticket>('/auth/sign-up', input);
    expect(answer.status).toBe(201);
    expect(Object.keys(answer.body)).toEqual(['ticketId']);
    expect((await hestia.emailsTo('taken@example.com'))[0]).toEqual({ kind: 'already-registered' });
  });

  it('creates one account when the same code arrives twice together', async () => {
    const browser = hestia.browser();
    const email = 'twice@example.com';
    const input = { name: 'Bia', email, password: PASSWORD, acceptedTerms: true };
    const { body } = await browser.post<Ticket>('/auth/sign-up', input);
    const code = await hestia.codeSentTo(email);
    const answers = await Promise.all(
      Array.from({ length: 4 }, () =>
        hestia.browser().post('/auth/sign-up/code', { ...body, code }),
      ),
    );
    expect(answers.filter(({ status }) => status === 201)).toHaveLength(1);
  });

  it('refuses short and easy passwords', async () => {
    const input = { name: 'X', email: 'weak@example.com', acceptedTerms: true };
    const browser = hestia.browser();
    const short = await browser.post<{ fields: object }>('/auth/sign-up', {
      ...input,
      password: 'curta',
    });
    expect(short.status).toBe(400);
    expect(short.body.fields).toHaveProperty('password');
    const easy = await browser.post('/auth/sign-up', { ...input, password: 'aaaaaaaaaaaaaaaaaa' });
    expect(easy.body.code).toBe('WEAK_PASSWORD');
  });
});

describe('language', () => {
  it('comes from the browser, and names what a new home starts with', async () => {
    const browser = await hestia.newPerson('english@example.com', 'en');
    expect((await browser.get<Me>('/account')).body.locale).toBe('en');
    expect(browser.cookies.get('hestia-locale')).toBe('en');
    const { body: setup } = await browser.get<HomeSetup>('/setup');
    expect(setup.categories.at(-1)?.name).toBe('Other');
    expect(setup.currency).toBe('USD');
  });

  it('follows the account to another browser once it is changed', async () => {
    const email = 'translated@example.com';
    const browser = await hestia.newPerson(email, 'en');
    expect((await browser.put('/account/locale', { locale: 'pt-BR' })).status).toBe(204);
    expect((await browser.put('/account/locale', { locale: 'fr' })).status).toBe(400);
    expect((await browser.get<Me>('/account')).body.locale).toBe('pt-BR');

    const other = hestia.browser({ locale: 'en' });
    const { body } = await signIn(other, email);
    const code = await hestia.codeSentTo(email);
    const step = { method: 'email', ticketId: body.ticketId, code };
    expect((await other.post('/auth/sign-in/second-step', step)).status).toBe(200);
    expect(other.cookies.get('hestia-locale')).toBe('pt-BR');
  });
});

describe('sign-in', () => {
  it('asks a new browser for the e-mail code and trusts it afterwards', async () => {
    const email = 'device@example.com';
    await hestia.newPerson(email);
    const browser = hestia.browser();
    const { body } = await signIn(browser, email);
    expect(body).toMatchObject({ status: 'second-step', method: 'email' });
    const code = await hestia.codeSentTo(email);
    const step = { method: 'email', ticketId: body.ticketId, code };
    expect((await browser.post('/auth/sign-in/second-step', step)).status).toBe(200);
    expect((await browser.post('/auth/sign-out')).status).toBe(204);
    expect((await browser.get('/account')).status).toBe(401);
    expect((await signIn(browser, email)).body).toEqual({ status: 'signed-in' });
  });

  it('gives the same answer for a wrong password and an unknown e-mail', async () => {
    await hestia.newPerson('known@example.com');
    const browser = hestia.browser();
    const wrong = await signIn(browser, 'known@example.com', 'outra senha qualquer');
    const unknown = await signIn(browser, 'nobody@example.com', 'outra senha qualquer');
    expect(wrong.status).toBe(422);
    expect(unknown).toEqual(wrong);
  });

  it('takes five guesses at a code, even when they all arrive together', async () => {
    const email = 'guess@example.com';
    await hestia.newPerson(email);
    const browser = hestia.browser();
    const { body } = await signIn(browser, email);
    const code = await hestia.codeSentTo(email);
    const wrong = code === '000000' ? '000001' : '000000';
    const guess = (value: string) =>
      hestia.browser().post('/auth/sign-in/second-step', {
        method: 'email',
        ticketId: body.ticketId,
        code: value,
      });
    await Promise.all(Array.from({ length: 12 }, () => guess(wrong)));
    expect((await guess(code)).status).toBe(422);
  });

  it('does not let a stranger asking for codes lock the owner out', async () => {
    const email = 'target@example.com';
    await hestia.newPerson(email);
    const stranger = hestia.browser({ address: '198.51.100.9' });
    const ask = () => stranger.post('/auth/password-reset', { email });
    const answers = await Promise.all(Array.from({ length: 8 }, ask));
    expect(answers.filter(({ status }) => status === 429)).toHaveLength(3);
    expect((await signIn(hestia.browser(), email)).status).toBe(200);
    expect((await hestia.browser().post('/auth/password-reset', { email })).status).toBe(201);
  });

  it('stops trusting a browser whose session was ended from the list', async () => {
    const email = 'lost@example.com';
    const laptop = await hestia.newPerson(email);
    const { body: sessions } = await laptop.get<{ id: string }[]>('/account/sessions');
    expect((await laptop.delete(`/account/sessions/${sessions[0]?.id}`)).status).toBe(204);
    expect((await signIn(laptop, email)).body).toMatchObject({ method: 'email' });
  });

  it('never trusts again a token that lost its trust', async () => {
    const email = 'token@example.com';
    const browser = await hestia.newPerson(email);
    const stolen = browser.cookies.get('hestia-device') ?? '';
    await browser.put('/account/password', { password: 'uma girafa de patins' });
    await browser.post('/auth/sign-out');
    const { body } = await signIn(browser, email, 'uma girafa de patins');
    const code = await hestia.codeSentTo(email);
    await browser.post('/auth/sign-in/second-step', {
      method: 'email',
      ticketId: body.ticketId,
      code,
    });
    const thief = hestia.browser();
    thief.cookies.set('hestia-device', stolen);
    expect((await signIn(thief, email, 'uma girafa de patins')).body.method).toBe('email');
  });

  it('leaves no session of the old password behind a change', async () => {
    const email = 'race@example.com';
    const owner = await hestia.newPerson(email);
    const device = owner.cookies.get('hestia-device') ?? '';
    const others = Array.from({ length: 6 }, () => {
      const browser = hestia.browser();
      browser.cookies.set('hestia-device', device);
      return browser;
    });
    await Promise.all([
      owner.put('/account/password', { password: 'uma girafa de patins' }),
      ...others.map((browser) => signIn(browser, email)),
    ]);
    const left = await Promise.all(others.map((browser) => browser.get('/account')));
    expect(left.map(({ status }) => status)).toEqual(others.map(() => 401));
    expect((await owner.get('/account')).status).toBe(200);
  });

  it('slows down whoever keeps trying passwords', async () => {
    const answers = await Promise.all(
      Array.from({ length: 14 }, () => signIn(hestia.browser(), 'brute@example.com', 'errada')),
    );
    expect(answers.filter(({ status }) => status === 429)).toHaveLength(4);
  });
});

describe('authenticator', () => {
  it('asks for the app on every sign-in and never takes a code twice', async () => {
    const email = 'totp@example.com';
    const { browser, secret } = await withAuthenticator(email);
    await browser.post('/auth/sign-out');
    const { body } = await signIn(browser, email);
    expect(body.method).toBe('authenticator');
    const code = appCode(secret);
    const tickets = await Promise.all([1, 2, 3].map(() => signIn(hestia.browser(), email)));
    const answers = await Promise.all(
      tickets.map((ticket) =>
        hestia.browser().post('/auth/sign-in/second-step', {
          method: 'authenticator',
          ticketId: ticket.body.ticketId,
          code,
        }),
      ),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 422, 422]);
  });

  it('does not open the account of the authenticator with a code by e-mail', async () => {
    const email = 'downgrade@example.com';
    await withAuthenticator(email);
    const { body } = await signIn(hestia.browser(), email);
    const step = { method: 'email', ticketId: body.ticketId, code: '123456' };
    expect((await hestia.browser().post('/auth/sign-in/second-step', step)).status).toBe(422);
  });

  it('warns the owner about someone guessing, who can still reset the password', async () => {
    const email = 'guessed@example.com';
    const { secret } = await withAuthenticator(email);
    const thief = hestia.browser({ address: '198.51.100.7' });
    for (let tries = 0; tries < 11; tries++) {
      const { body } = await signIn(hestia.browser({ address: `198.51.100.${tries}` }), email);
      const step = { method: 'authenticator', ticketId: body.ticketId, code: '000000' };
      await thief.post('/auth/sign-in/second-step', step);
    }
    expect(await hestia.emailsTo(email)).toContainEqual({
      kind: 'notice',
      notice: 'second-factor-tries',
    });
    const browser = hestia.browser();
    const { body } = await browser.post<Ticket>('/auth/password-reset', { email });
    const code = appCode(secret);
    const reset = await browser.post('/auth/password-reset/code', {
      ...body,
      code: await hestia.codeSentTo(email),
      password: 'um elefante no telhado',
      secondFactor: `${code.slice(0, 3)} ${code.slice(3)}`,
    });
    expect(reset.body).toEqual({ status: 'done' });
  });

  it('takes a recovery code only once', async () => {
    const email = 'recovery@example.com';
    const { recoveryCodes } = await withAuthenticator(email);
    expect(new Set(recoveryCodes).size).toBe(10);
    const use = async () => {
      const { body } = await signIn(hestia.browser(), email);
      const step = { method: 'recovery', ticketId: body.ticketId, code: recoveryCodes[0] };
      return (await hestia.browser().post('/auth/sign-in/second-step', step)).status;
    };
    expect(await use()).toBe(200);
    expect(await use()).toBe(422);
  });
});

describe('password reset', () => {
  const newPassword = 'um elefante no telhado';

  it('changes the password and signs out everywhere', async () => {
    const email = 'reset@example.com';
    const old = await hestia.newPerson(email);
    await hestia.owner.query(
      `INSERT INTO passkeys (user_id, credential_id, public_key, counter, transports, name)
       SELECT id, 'left-behind', '', 0, '{}', 'x' FROM users WHERE email = $1`,
      [email],
    );
    const browser = hestia.browser();
    const { body } = await browser.post<Ticket>('/auth/password-reset', { email });
    const code = await hestia.codeSentTo(email);
    const input = { ...body, code, password: newPassword };
    expect((await browser.post('/auth/password-reset/code', input)).body).toEqual({
      status: 'done',
    });
    expect((await old.get('/account')).status).toBe(401);
    const passkeys = `SELECT FROM passkeys WHERE credential_id = 'left-behind'`;
    expect((await hestia.owner.query(passkeys)).rowCount).toBe(0);
    expect((await signIn(browser, email)).status).toBe(422);
    expect((await signIn(browser, email, newPassword)).status).toBe(200);
    expect((await browser.post('/auth/password-reset/code', input)).status).toBe(422);
  });

  it('does not go around the authenticator', async () => {
    const email = 'reset-totp@example.com';
    const { secret } = await withAuthenticator(email);
    const browser = hestia.browser();
    const { body } = await browser.post<Ticket>('/auth/password-reset', { email });
    const input = { ...body, code: await hestia.codeSentTo(email), password: newPassword };
    const reset = (secondFactor?: string) =>
      browser.post<{ status: string }>('/auth/password-reset/code', { ...input, secondFactor });
    expect((await reset()).body.status).toBe('second-factor-required');
    expect((await reset('000000')).status).toBe(422);
    expect((await signIn(browser, email)).status).toBe(200);
    expect((await reset(appCode(secret))).body.status).toBe('done');
  });
});

describe('account', () => {
  it('asks for the password again before a sensitive change', async () => {
    const browser = await hestia.newPerson('confirm@example.com');
    await hestia.owner.query(`UPDATE sessions SET confirmed_at = now() - interval '11 minutes'`);
    const change = () => browser.put('/account/password', { password: 'uma girafa de patins' });
    expect((await change()).body.code).toBe('CONFIRM_IDENTITY');
    for (const [method, path] of [
      ['DELETE', '/account'],
      ['GET', '/account/export'],
      ['POST', '/account/authenticator'],
      ['DELETE', '/account/authenticator'],
      ['POST', '/account/passkeys'],
      ['POST', '/account/recovery-codes'],
    ] as const) {
      expect((await browser.ask(method, path)).status, `${method} ${path}`).toBe(403);
    }
    const confirm = { method: 'password', password: PASSWORD };
    expect((await browser.post('/account/confirm-identity', confirm)).status).toBe(204);
    expect((await change()).status).toBe(204);
    expect((await browser.get('/account')).status).toBe(200);
  });

  it('moves to another e-mail only with the code sent there', async () => {
    const browser = await hestia.newPerson('before@example.com');
    const { body } = await browser.post<Ticket>('/account/email', { email: 'after@example.com' });
    const code = await hestia.codeSentTo('after@example.com');
    const stranger = await hestia.newPerson('stranger@example.com');
    expect((await stranger.post('/account/email/code', { ...body, code })).status).toBe(422);
    expect((await browser.post('/account/email/code', { ...body, code })).status).toBe(204);
    expect((await browser.get<Me>('/account')).body.email).toBe('after@example.com');
  });

  it('does not let one person end the session of another', async () => {
    const victim = await hestia.newPerson('victim@example.com');
    const { body } = await victim.get<{ id: string }[]>('/account/sessions');
    const attacker = await hestia.newPerson('attacker@example.com');
    expect((await attacker.delete(`/account/sessions/${body[0]?.id}`)).status).toBe(404);
    expect((await victim.get('/account')).status).toBe(200);
  });

  it('leaves nothing behind when deleted', async () => {
    const browser = await hestia.newPerson('gone@example.com');
    const homes = async () => (await hestia.owner.query('SELECT FROM homes')).rowCount ?? 0;
    const before = await homes();
    expect((await browser.delete('/account')).status).toBe(204);
    expect(await homes()).toBe(before - 1);
    const left = await hestia.owner.query(`SELECT FROM users WHERE email = 'gone@example.com'`);
    expect(left.rowCount).toBe(0);
  });
});

describe('requests from elsewhere', () => {
  it('refuses to change anything for another site', async () => {
    const browser = await hestia.newPerson('csrf@example.com');
    const origins: Record<string, string>[] = [
      { origin: 'https://evil.example' },
      { origin: 'null' },
      {},
    ];
    for (const headers of origins) {
      const answer = await browser.ask<{ code: string }>(
        'POST',
        '/auth/sign-out',
        undefined,
        headers,
      );
      expect(answer.body.code).toBe('FOREIGN_ORIGIN');
    }
    expect((await browser.get('/account')).status).toBe(200);
  });

  it('is closed by default', async () => {
    for (const path of ['/setup', '/months/2026-12', '/series', '/account', '/account/sessions']) {
      expect((await hestia.browser().get(path)).status, path).toBe(401);
    }
  });
});
