import { chooseLocale, LOCALE_COOKIE, type Locale } from '@hestia/contracts';
import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** Where a request comes from. */
export interface Client {
  /** Whom the limits count against. */
  address: string;
  /** The browser and system, as shown on the list of devices; empty when not known. */
  device: string;
  /** The language of the page the request came from. */
  locale: Locale;
}

const BROWSERS: [RegExp, string][] = [
  [/Edg(A|iOS)?\//, 'Edge'],
  [/OPR\//, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/(Firefox|FxiOS)\//, 'Firefox'],
  [/(Chrome|CriOS)\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];
const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X/, 'Mac'],
  [/Linux|CrOS/, 'Linux'],
];

function describeDevice(userAgent = ''): string {
  const find = (list: [RegExp, string][]) => list.find(([test]) => test.test(userAgent))?.[1];
  return [find(BROWSERS), find(SYSTEMS)].filter(Boolean).join(' · ');
}

/** One IPv6 connection holds a whole /64 of addresses: counted one by one, no limit would hold. */
export function networkOf(address: string): string {
  const [, mapped] = /^::ffff:([\d.]+)$/i.exec(address) ?? [];
  if (mapped || !address.includes(':')) return mapped ?? address;
  const [head = '', tail] = address.split('::');
  const groups = head ? head.split(':') : [];
  // Zeros fill the gap of '::'; past the first four groups they do not matter.
  if (tail !== undefined) {
    const missing = 8 - groups.length - (tail ? tail.split(':').length : 0);
    groups.push(...Array<string>(missing).fill('0'), ...(tail ? tail.split(':') : []));
  }
  return `${groups.slice(0, 4).join(':')}::/64`;
}

export const FromClient = createParamDecorator((_: unknown, context: ExecutionContext): Client => {
  const request = context.switchToHttp().getRequest<Request>();
  return {
    address: networkOf(request.ip ?? 'unknown'),
    device: describeDevice(request.headers['user-agent']),
    locale: chooseLocale(request.cookies?.[LOCALE_COOKIE], request.headers['accept-language']),
  };
});
