import type { SVGProps } from 'react';
type IconName = 'github' | 'linkedin' | 'scholar' | 'mail' | 'sun' | 'moon';
export function SiteIcon({ name, ...props }: SVGProps<SVGSVGElement> & { name: IconName }) {
  const paths = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    scholar: <><path d="m2 9 10-7 10 7-10 7L2 9Z"/><path d="M6 12v6c3 3 9 3 12 0v-6M22 9v8"/></>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>,
    moon: <path d="M20 15.3A8.5 8.5 0 0 1 8.7 4 8.5 8.5 0 1 0 20 15.3Z"/>,
    github: <><path d="M9 19c-4 1-4-2-6-2m12 5v-3.8a3.3 3.3 0 0 0-.9-2.6c3-.4 6.1-1.5 6.1-6.6a5.1 5.1 0 0 0-1.4-3.5 4.7 4.7 0 0 0-.1-3.5s-1.1-.4-3.6 1.3a12.5 12.5 0 0 0-6.4 0C6.2 1.6 5.1 2 5.1 2A4.7 4.7 0 0 0 5 5.5 5.1 5.1 0 0 0 3.6 9c0 5.1 3.1 6.2 6.1 6.6a3.3 3.3 0 0 0-.9 2.6V22"/></>,
    linkedin: <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7.5 10v7m4-7v7m0-4a3 3 0 0 1 6 0v4"/><circle cx="7.5" cy="7" r=".6" fill="currentColor" stroke="none"/></>,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
