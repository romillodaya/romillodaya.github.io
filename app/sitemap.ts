import type { MetadataRoute } from 'next';
import { siteUrl } from '../lib/site-url';
import { posts } from '../lib/writing';

export const dynamic = 'force-static';

// The CV and the notes ask search engines not to list them, so they stay out of this list.
export default function sitemap(): MetadataRoute.Sitemap {
  const writing = posts.length ? ['writing/', ...posts.map(({ slug }) => `writing/${slug}/`)] : [];
  return ['', 'about/', 'publications/', 'research/', ...writing].map((path) => ({ url: new URL(path, siteUrl).href }));
}
