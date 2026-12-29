'use client';

import { useRef, useState, type ReactNode } from 'react';
import type { ShapeName } from './dot-shapes';
import { useDots } from './use-dots';
import styles from '../home.module.css';

export type Step = { shape: ShapeName; label: string };

/** Each step matches one `[data-step]` in `children`, in the same order, whose id is the shape's name. */
export function DotStory({ steps, children }: { steps: readonly Step[]; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const canvas = useDots(steps.map(({ shape }) => shape), { root, onStep: setActive });

  return (
    <div ref={root} className={styles.story} data-scene={steps[active].shape}>
      <div className={styles.track} aria-hidden="true">
        <div className={styles.stage}><canvas ref={canvas} /></div>
      </div>
      {children}
      <div className={`${styles.track} ${styles.railTrack}`}>
        <nav className={styles.rail} aria-label="Jump to a project">
          {steps.map(({ shape, label }, index) => (
            <a key={shape} href={`#${shape}`} aria-current={index === active ? 'true' : undefined}><span>{label}</span></a>
          ))}
        </nav>
      </div>
    </div>
  );
}
