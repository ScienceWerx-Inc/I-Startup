import type { MetadataRoute } from 'next';

import { siteUrl } from './site-url';

/** The public pages: the landing page, pricing, the start of the assessment, sign in, and certificate lookup. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return ['', '/pricing', '/start', '/sign-in', '/verify'].map((path) => ({ url: `${base}${path}` }));
}
