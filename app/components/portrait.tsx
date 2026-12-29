import Image from 'next/image';
import { assetPath } from '../../lib/asset-path';
import { identity } from '../content/profile';

export function Portrait() {
  return (
    <div className="portrait">
      <Image
        src={assetPath('/images/romil-portrait.webp')}
        alt={`Illustrated portrait of ${identity.name} with books, a laptop, a small Totoro and a coffee mug`}
        width={900}
        height={900}
        loading="eager"
        unoptimized
      />
    </div>
  );
}
