import localFont from 'next/font/local';

/** A typeface made for long reading, loaded only on essays and notes. */
export const reading = localFont({
  src: [
    { path: './literata.woff2', weight: '200 900', style: 'normal' },
    { path: './literata-italic.woff2', weight: '200 900', style: 'italic' },
  ],
  variable: '--font-reading',
  display: 'swap',
});
