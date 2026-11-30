import { assetPath } from '../../lib/asset-path';
import { identity } from '../content/profile';
import { SocialLinks } from './social-links';
import { SiteIcon } from './site-icon';
import { navigation } from './site-navigation';
import { Wordmark } from './wordmark';

export function SiteFooter() {
  return (
    <footer className="footer-landscape">
      <svg className="footer-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 55C190 92 210 10 460 38S750 110 980 48 1260 17 1440 42V90H0Z" />
      </svg>
      <div className="site-footer">
        <div>
          <Wordmark />
          <h2>Contact</h2>
          <a className="footer-contact" href={`mailto:${identity.email}`}>
            <SiteIcon name="mail" width="22" height="22" />
            {identity.email}
          </a>
        </div>
        <div className="footer-right">
          <SocialLinks />
          <nav aria-label="Footer navigation">
            {navigation.map(({ href, label }) => <a key={href} href={assetPath(href)}>{label}</a>)}
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {identity.name}</span>
          <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
        </div>
      </div>
    </footer>
  );
}
