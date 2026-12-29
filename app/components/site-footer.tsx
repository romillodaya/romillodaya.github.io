import { identity } from '../content/profile';
import { SocialLinks } from './social-links';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div>
        <h2>Say hello</h2>
        <a className="footer-contact" href={`mailto:${identity.email}`}>{identity.email}</a>
      </div>
      <SocialLinks />
      <p>© {new Date().getFullYear()} {identity.name}</p>
    </footer>
  );
}
