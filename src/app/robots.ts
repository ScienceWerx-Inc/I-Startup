import type { MetadataRoute } from 'next';

import { siteUrl } from './site-url';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Signed-in and admin areas: nothing for a crawler there.
      disallow: ['/admin', '/api/', '/interview', '/learn', '/team', '/join/', '/certificate/'],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
