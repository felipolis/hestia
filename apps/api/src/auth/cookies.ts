import { LOCALE_COOKIE, type Locale } from '@hestia/contracts';
import { Injectable } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { ApiEnvironment } from '../config/environment.js';

/** The longest a session lasts. The database ends it sooner when nobody uses it. */
export const SESSION_DAYS = 60;
export const DEVICE_DAYS = 180;
const LOCALE_DAYS = 365;
const DAY = 24 * 60 * 60 * 1000;

/** The cookies of the site. The page's own scripts can only read the one with the language. */
@Injectable()
export class Cookies {
  private readonly sessionName: string;
  private readonly deviceName: string;
  private readonly options: CookieOptions;

  constructor(environment: ApiEnvironment) {
    const secure = environment.siteUrl.protocol === 'https:';
    // With this prefix the browser itself refuses a cookie planted by a subdomain.
    const prefix = secure ? '__Host-' : '';
    this.sessionName = `${prefix}hestia-session`;
    this.deviceName = `${prefix}hestia-device`;
    this.options = { httpOnly: true, secure, sameSite: 'lax', path: '/' };
  }

  readSession(request: Request): string | undefined {
    return this.read(request, this.sessionName);
  }

  writeSession(response: Response, token: string): void {
    response.cookie(this.sessionName, token, { ...this.options, maxAge: SESSION_DAYS * DAY });
  }

  clearSession(response: Response): void {
    response.clearCookie(this.sessionName, this.options);
  }

  readDevice(request: Request): string | undefined {
    return this.read(request, this.deviceName);
  }

  writeDevice(response: Response, token: string): void {
    response.cookie(this.deviceName, token, { ...this.options, maxAge: DEVICE_DAYS * DAY });
  }

  /** Keeps the page in the person's language after they leave. */
  writeLocale(response: Response, locale: Locale): void {
    const options = { ...this.options, httpOnly: false, maxAge: LOCALE_DAYS * DAY };
    response.cookie(LOCALE_COOKIE, locale, options);
  }

  private read(request: Request, name: string): string | undefined {
    const value: unknown = request.cookies?.[name];
    return typeof value === 'string' && value ? value : undefined;
  }
}
