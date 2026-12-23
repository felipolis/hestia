import 'server-only';
import type { Me } from '@hestia/contracts';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { readAnswer } from './api';
import { Problem } from './problem';

const API_URL = process.env.API_URL ?? 'http://127.0.0.1:4901';
/** The API gives it the prefix when the site has HTTPS. */
const SESSION_COOKIES = ['hestia-session', '__Host-hestia-session'];

/** Asks the API on behalf of the person opening the page. */
export async function askFor<Answer>(path: string): Promise<Answer> {
  const address = (await headers()).get('x-forwarded-for');
  const response = await fetch(API_URL + path, {
    cache: 'no-store',
    headers: {
      cookie: (await cookies()).toString(),
      ...(address && { 'x-forwarded-for': address }),
    },
  });
  return readAnswer<Answer>(response);
}

/** Whether someone may be signed in: only the API knows if the session still counts. */
export async function hasSession(): Promise<boolean> {
  const jar = await cookies();
  return SESSION_COOKIES.some((name) => jar.has(name));
}

/** Who is signed in, or null. Asked once for each page, however many parts need it. */
export const findMe = cache(async (): Promise<Me | null> => {
  try {
    return await askFor<Me>('/account');
  } catch (error) {
    if (error instanceof Problem && error.code === 'NOT_SIGNED_IN') return null;
    throw error;
  }
});

/** Only lets through whoever is signed in and has finished the welcome. */
export async function requireMe(): Promise<Me> {
  const me = await findMe();
  if (!me) redirect('/sign-in');
  if (!me.onboarded) redirect('/welcome');
  return me;
}
