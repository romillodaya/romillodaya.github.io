import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { assetPath } from '../lib/asset-path';
import { siteUrl } from '../lib/site-url';
import { SiteFooter } from './components/site-footer';
import { SiteHeader } from './components/site-header';
import { identity } from './content/profile';
import './globals.css';
const dmSans = localFont({ src: [{ path: '../public/fonts/dm-sans-regular.ttf', weight: '400' }, { path: '../public/fonts/dm-sans-bold.ttf', weight: '700' }], variable: '--font-dm', display: 'swap' });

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
      alt: `Hi, I’m ${identity.givenName}. ${name}, machine learning engineer`,
    }],
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  colorScheme: 'dark light',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0f1012' },
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Shared font tokens resolve on :root, so their font variables must live here too.
    <html lang="en" data-theme="dark" className={dmSans.variable} suppressHydrationWarning>
      <body id="top">
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('romil-theme');if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.dataset.theme=t;}catch(e){}})();` }} />
        <a className="skip-link" href="#main-content">Skip to content</a>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
