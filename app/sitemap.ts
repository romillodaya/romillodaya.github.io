import type { MetadataRoute } from 'next';
import { siteUrl } from '../lib/site-url';
import { navigation } from './components/site-navigation';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', ...navigation.map(({ href }) => href)].map((path) => ({
    url: new URL(path.slice(1), siteUrl).href,
  }));
}
