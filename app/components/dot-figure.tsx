'use client';

import type { ShapeName } from './dot-shapes';
import { useDots } from './use-dots';

export function DotFigure({ shape, className }: { shape: ShapeName; className?: string }) {
  const canvas = useDots([shape]);
  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
