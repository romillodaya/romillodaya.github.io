import type { ReactNode } from 'react';
import { DotFigure } from './dot-figure';
import type { ShapeName } from './dot-shapes';
import styles from './page-intro.module.css';

/** The top of a page, with one dot shape beside the title. The shape also sets the page's colours. */
export function PageIntro({ title, shape, children }: { title: string; shape: ShapeName; children?: ReactNode }) {
  return (
    <header className={styles.intro} data-scene={shape}>
      <div className="page-hero">
        <h1>{title}</h1>
        {children}
      </div>
      <DotFigure shape={shape} className={styles.figure} />
    </header>
  );
}
