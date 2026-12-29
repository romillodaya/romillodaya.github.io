'use client';

import { useState } from 'react';
import styles from './knowledge.module.css';

type Node = { title: string; href: string; scene: string };
type Edge = { from: number; to: number; count: number };

const size = 1060;
const center = size / 2;
const radius = 235;
const strongestPerArea = 4;

function position(index: number, total: number, distance: number) {
  const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
  // Rounding keeps server and browser markup identical.
  return { x: +(center + distance * Math.cos(angle)).toFixed(2), y: +(center + distance * Math.sin(angle)).toFixed(2), degrees: +((angle * 180) / Math.PI).toFixed(2) };
}

export function ConnectionMap({ nodes, edges }: { nodes: Node[]; edges: Edge[] }) {
  const [active, setActive] = useState<number | null>(null);
  const strongest = Math.max(...edges.map(({ count }) => count));
  const ranked = [...edges].sort((a, b) => b.count - a.count);
  const main = new Set(nodes.flatMap((_, index) => ranked.filter(({ from, to }) => from === index || to === index).slice(0, strongestPerArea)));
  const related = new Set(edges.filter(({ from, to }) => from === active || to === active).flatMap(({ from, to }) => [from, to]));

  return (
    <figure className={styles.map}>
      <svg viewBox={`0 0 ${size} ${size}`} role="group" aria-label="Areas arranged in a circle, joined by lines that get thicker with the number of topic links between them">
        {edges.filter((edge) => main.has(edge) || edge.from === active || edge.to === active).map(({ from, to, count }) => {
          const start = position(from, nodes.length, radius);
          const end = position(to, nodes.length, radius);
          return (
            <path
              key={`${from}-${to}`}
              className={styles.edge}
              data-active={from === active || to === active}
              data-dim={active !== null && from !== active && to !== active}
              d={`M${start.x} ${start.y}Q${center} ${center} ${end.x} ${end.y}`}
              strokeWidth={+(0.6 + (count / strongest) * 5).toFixed(2)}
            />
          );
        })}
        {nodes.map(({ title, href, scene }, index) => {
          const dot = position(index, nodes.length, radius);
          const label = position(index, nodes.length, radius + 14);
          const flip = label.x < center - 1;
          return (
            <a
              key={href}
              href={href}
              className={styles.node}
              data-tint={scene}
              data-dim={active !== null && active !== index && !related.has(index)}
              onPointerEnter={() => setActive(index)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            >
              <circle cx={dot.x} cy={dot.y} r="8" />
              <text
                x={label.x}
                y={label.y}
                dominantBaseline="middle"
                textAnchor={flip ? 'end' : 'start'}
                transform={`rotate(${flip ? label.degrees + 180 : label.degrees} ${label.x} ${label.y})`}
              >
                {title}
              </text>
            </a>
          );
        })}
      </svg>
      <figcaption>Lines join areas whose topics link to each other, and thicker means more links. Each area shows its {strongestPerArea} strongest. Point at one to see them all.</figcaption>
    </figure>
  );
}
