import { identity } from '../app/content/profile';
import { assetPath } from './asset-path';

export const siteUrl = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? assetPath('/'), identity.website);
if (!siteUrl.pathname.endsWith('/')) siteUrl.pathname += '/';
