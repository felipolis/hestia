import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  typedRoutes: true,
  images: { formats: ['image/avif', 'image/webp'] },
  /** The API answers under the site's own address, so its cookies never leave home. */
  rewrites: async () => [
    {
      source: '/api/:path*',
      destination: `${process.env.API_URL ?? 'http://127.0.0.1:4901'}/:path*`,
    },
  ],
};

export default createNextIntlPlugin()(config);
