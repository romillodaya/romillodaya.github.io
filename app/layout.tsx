import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { assetPath } from '../lib/asset-path';
import { siteUrl } from '../lib/site-url';
import { SiteFooter } from './components/site-footer';
import { SiteHeader } from './components/site-header';
import { navigation } from './components/site-navigation';
import { identity } from './content/profile';
import './globals.css';
const display = localFont({ src: './fonts/bricolage-grotesque.woff2', weight: '200 800', variable: '--font-display', display: 'swap' });

const { name } = identity;

export const metadata: Metadata = {
  metadataBase: siteUrl,
  icons: { icon: assetPath('/favicon.svg') },
  title: {
    default: name,
    template: `%s · ${name}`,
  },
  openGraph: {
    siteName: name,
    type: 'website',
    images: [{
      url: '/og.png',
      width: 1200,
      height: 630,
      alt: `${name}. Machine learning for sound, video and images`,
    }],
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: '#edf2f8',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Shared font tokens resolve on :root, so their font variables must live here too.
    <html lang="en" data-theme="light" className={display.variable} suppressHydrationWarning>
      <body id="top">
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('site-theme');if(t==='dark')document.documentElement.dataset.theme=t;}catch(e){}})();` }} />
        <a className="skip-link" href="#main-content">Skip to content</a>
        <SiteHeader navigation={navigation} />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
