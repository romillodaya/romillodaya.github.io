import Image from 'next/image';
import { assetPath } from '../../lib/asset-path';
import { identity } from '../content/profile';

export function Scribble({ className = '' }: { className?: string }) {
  return <svg className={`scribble ${className}`} viewBox="0 0 270 17" preserveAspectRatio="none" aria-hidden="true"><path d="M3 12C62 0 162 1 267 9M10 15C87 6 170 8 243 13"/></svg>;
}
export function Portrait() {
  return (
    <div className="portrait-illustration">
      <Image
        src={assetPath('/images/romil-portrait.png')}
        alt={`Illustrated portrait of ${identity.name} with books, a laptop, and a coffee mug`}
        width={1254}
        height={1254}
        loading="eager"
        unoptimized
      />
    </div>
  );
}
