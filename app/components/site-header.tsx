'use client';

import { usePathname } from 'next/navigation';
import { assetPath } from '../../lib/asset-path';
import { navigation } from './site-navigation';
import { ThemeSwitch } from './theme-switch';
import { Wordmark } from './wordmark';

export function SiteHeader() {
  const pathname = usePathname();
  const currentPath = pathname.endsWith('/') ? pathname : `${pathname}/`;

  return (
    <header className="site-header">
      <Wordmark />
      <nav aria-label="Primary navigation">
        {navigation.map(({ href, label }) => (
          <a key={href} href={assetPath(href)} aria-current={currentPath.startsWith(href) ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <ThemeSwitch />
    </header>
  );
}
