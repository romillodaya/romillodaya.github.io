'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { startDots, type DotOptions } from './dot-engine';
import { graphShape, shapeBuilders, type Graph, type ShapeName } from './dot-shapes';

type Options = Omit<DotOptions, 'root'> & { root?: RefObject<HTMLElement | null> };

/** Draws named shapes, or graphs made from data, on the canvas that gets the returned ref. */
export function useDots(sources: readonly (ShapeName | Graph)[], { root, onStep, onPlace, onlyOnHover }: Options = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const key = JSON.stringify(sources);

  useEffect(() => {
    if (!canvasRef.current) return;
    const shapes = (JSON.parse(key) as typeof sources).map((source) => (typeof source === 'string' ? shapeBuilders[source]() : graphShape(source)));
    return startDots(canvasRef.current, shapes, { root: root?.current, onStep, onPlace, onlyOnHover });
  }, [key, root, onStep, onPlace, onlyOnHover]);

  return canvasRef;
}
