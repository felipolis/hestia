import './globals.css';
import { config } from '@fortawesome/fontawesome-svg-core';
import type { Metadata, Viewport } from 'next';
import { Figtree, Gabarito } from 'next/font/google';
import { cookies } from 'next/headers';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AriaLanguage } from '@/i18n/aria-language';
import { readTheme, THEME_COOKIE } from '@/lib/theme';

// The stylesheet above already does this work, without a script writing styles on the page.
config.autoAddCss = false;

const gabarito = Gabarito({ subsets: ['latin'], variable: '--font-gabarito' });
const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree' });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('site');
  return {
    metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:4900'),
    title: { default: t('title'), template: '%s | Hestia' },
    description: t('description'),
    applicationName: 'Hestia',
  };
}
export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8edf2' },
    { media: '(prefers-color-scheme: dark)', color: '#1a0a1e' },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const theme = readTheme((await cookies()).get(THEME_COOKIE)?.value);
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      className={`${gabarito.variable} ${figtree.variable}`}
      {...(theme !== 'system' && { 'data-theme': theme })}
    >
      <body>
        <NextIntlClientProvider>
          <AriaLanguage locale={locale}>{children}</AriaLanguage>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
