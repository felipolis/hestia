import type { MetadataRoute } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getTranslations('site');
  return {
    name: 'Hestia',
    short_name: 'Hestia',
    description: t('tagline'),
    lang: await getLocale(),
    start_url: '/month',
    display: 'standalone',
    background_color: '#f8edf2',
    theme_color: '#f8edf2',
    icons: [
      { src: '/art/app-icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/art/app-icon.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
