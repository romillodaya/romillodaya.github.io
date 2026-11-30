import type { MetadataRoute } from 'next';
import { assetPath } from '../lib/asset-path';
import { siteUrl } from '../lib/site-url';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: assetPath('/notes/') },
    sitemap: new URL('sitemap.xml', siteUrl).href,
  };
}
