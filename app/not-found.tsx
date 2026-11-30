import type { Metadata } from 'next';
import { assetPath } from '../lib/asset-path';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The requested page could not be found.',
};

export default function NotFound() {
  return (
    <main id="main-content" className="page-shell profile-page" tabIndex={-1}>
      <header className="page-hero">
        <h1>Page not found</h1>
        <a className="text-link" href={assetPath('/')}>Return home</a>
      </header>
    </main>
  );
}
