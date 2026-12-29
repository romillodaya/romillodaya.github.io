import { identity } from '../content/profile';
import { DotFigure } from './dot-figure';
import { SocialLinks } from './social-links';
import { SwellText } from './swell-text';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <DotFigure shape="wave" className="footer-dots" />
      <div className="footer-inner">
        <h2><SwellText text="Say hello" /></h2>
        <a className="footer-contact" href={`mailto:${identity.email}`}>{identity.email}</a>
        <div className="footer-end">
          <SocialLinks />
          <p>© {new Date().getFullYear()} {identity.name}</p>
        </div>
      </div>
    </footer>
  );
}
