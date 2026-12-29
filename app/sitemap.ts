import type { MetadataRoute } from 'next';
import { siteUrl } from '../lib/site-url';

export const dynamic = 'force-static';

// The CV and the notes are unlisted on purpose, so they stay out of this list.
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', 'about/', 'publications/', 'research/'].map((path) => ({ url: new URL(path, siteUrl).href }));
}
