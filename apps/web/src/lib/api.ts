import { ERROR_CODES, type ErrorBody } from '@hestia/contracts';
import { Problem } from './problem';

export async function readAnswer<Answer>(response: Response): Promise<Answer> {
  const text = await response.text();
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }
  if (response.ok) return body as Answer;
  const refusal = body as Partial<ErrorBody> | undefined;
  const code = ERROR_CODES.find((known) => known === refusal?.code);
  throw new Problem(code ?? 'UNEXPECTED', { fields: refusal?.fields ?? {} });
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function ask<Answer>(method: Method, path: string, body?: unknown): Promise<Answer> {
  const response = await fetch(`/api${path}`, {
    method,
    ...(body !== undefined && {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  }).catch(() => {
    throw new Problem('OFFLINE');
  });
  return readAnswer<Answer>(response);
}

/** The API as the browser calls it. */
export const api = {
  get: <Answer>(path: string) => ask<Answer>('GET', path),
  post: <Answer = void>(path: string, body?: unknown) => ask<Answer>('POST', path, body),
  put: <Answer = void>(path: string, body?: unknown) => ask<Answer>('PUT', path, body),
  patch: <Answer = void>(path: string, body?: unknown) => ask<Answer>('PATCH', path, body),
  delete: <Answer = void>(path: string) => ask<Answer>('DELETE', path),
};
