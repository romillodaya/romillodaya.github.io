'use client';

import { usePathname } from 'next/navigation';
import { assetPath } from '../../lib/asset-path';
import { ThemeSwitch } from './theme-switch';
import { Wordmark } from './wordmark';

type NavigationItem = { href: string; label: string };

export function SiteHeader({ navigation }: { navigation: readonly NavigationItem[] }) {
  const pathname = usePathname();
  const currentPath = pathname.endsWith('/') ? pathname : `${pathname}/`;

  return (
    <header className="site-header">
      <div className="header-inner">
      <Wordmark />
      <nav aria-label="Primary navigation">
        {navigation.map(({ href, label }) => (
          <a key={href} href={assetPath(href)} aria-current={currentPath.startsWith(href) ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <ThemeSwitch />
      </div>
    </header>
  );
}
