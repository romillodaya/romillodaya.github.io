import localFont from 'next/font/local';

/** A typeface made for long reading, loaded only on essay pages. */
export const reading = localFont({
  src: [
    { path: '../fonts/literata.woff2', weight: '200 900', style: 'normal' },
    { path: '../fonts/literata-italic.woff2', weight: '200 900', style: 'italic' },
  ],
  display: 'swap',
});
