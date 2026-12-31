import type { MetadataRoute } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const t = await getTranslations('site');
  return {
    name: 'Juno',
    short_name: 'Juno',
    description: t('tagline'),
    lang: await getLocale(),
    start_url: '/month',
    display: 'standalone',
    background_color: '#b5e3ff',
    theme_color: '#eef6fc',
    icons: [
      { src: '/art/app-icon.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/art/app-icon.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
