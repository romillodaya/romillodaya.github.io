import { assetPath } from '../../lib/asset-path';
import { identity } from '../content/profile';

export function Wordmark() {
  return <a className="wordmark" href={assetPath('/')} aria-label={`${identity.name}, home`}>{identity.name}</a>;
}
