import type { MetadataRoute } from 'next';

const PRIVATE = ['/api/', '/month', '/forecast', '/repeats', '/cards', '/settings', '/welcome'];

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: PRIVATE } };
}
