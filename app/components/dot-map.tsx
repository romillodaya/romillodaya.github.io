'use client';

import { useCallback, useRef, useState } from 'react';
import type { Graph } from './dot-shapes';
import { useDots } from './use-dots';
import styles from './dot-map.module.css';

type Props = { graph: Graph; places: readonly { title: string; href: string }[]; className?: string };

/** A graph whose nodes show their name under the pointer and open on click. The page must also list them as plain links. */
export function DotMap({ graph, places, className = '' }: Props) {
  const label = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState<number | null>(null);
  const showPlace = useCallback((index: number | null, x: number, y: number) => {
    setPlace(index);
    if (label.current && index !== null) label.current.style.translate = `${x}px ${y}px`;
  }, []);
  const canvas = useDots([graph], { onPlace: showPlace });

  return (
    <div
      className={`${styles.map} ${className}`}
      aria-hidden="true"
      data-place={place !== null || undefined}
      onClick={() => { if (place !== null) window.location.assign(places[place].href); }}
    >
      <canvas ref={canvas} />
      <span ref={label} className={styles.label}><span>{place !== null && places[place].title}</span></span>
    </div>
  );
}
