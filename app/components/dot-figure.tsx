'use client';

import type { ShapeName } from './dot-shapes';
import { useDots } from './use-dots';

type Props = { shape: ShapeName; className?: string; onlyOnHover?: boolean };

export function DotFigure({ shape, className, onlyOnHover }: Props) {
  const canvas = useDots([shape], { onlyOnHover });
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
