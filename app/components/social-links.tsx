import { identity } from '../content/profile';
import { SiteIcon } from './site-icon';

export function SocialLinks() {
  return (
    <div className="social-links">
      {identity.links.map(({ icon, href, name }) => (
        <a key={icon} className={`social-${icon}`} href={href} target="_blank" rel="noreferrer">
          <span className="social-icon"><SiteIcon name={icon} /></span>
          {name}<span className="visually-hidden"> (opens in a new tab)</span>
        </a>
      ))}
    </div>
  );
}
