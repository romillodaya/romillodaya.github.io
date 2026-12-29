'use client';

import { useRef, type ReactNode } from 'react';
import type { ShapeName } from './dot-shapes';
import { useDots } from './use-dots';
import styles from '../home.module.css';

/** One shape for each `[data-step]` in `children`, in the same order. */
export function DotStory({ shapes, children }: { shapes: readonly ShapeName[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useDots(shapes, root);

  return (
    <div ref={root} className={styles.story}>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.stage}><canvas ref={canvas} /></div>
      </div>
      {children}
    </div>
  );
}
