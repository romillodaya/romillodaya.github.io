'use client';

import { useState } from 'react';

const layerHeight = 72;
const layers = [
  { level: 2, pointCount: 4, label: 'Coarse grid' },
  { level: 1, pointCount: 12, label: 'Coarse grid' },
  { level: 0, pointCount: 48, label: 'Base graph' },
] as const;

function makePoints(count: number) {
  let seed = 42;

  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  }

  return Array.from({ length: count }, (_, id) => {
    const depth = 0.1 + random() * 0.8;
    return { id, x: 44 + random() * 171 + 38 * depth, y: 14 + 44 * depth };
  });
}

// Every coarser layer takes a prefix of the same seeded point cloud.
const points = makePoints(layers[2].pointCount);
const sharedPoints = points.slice(0, layers[0].pointCount);

export function HnswLayers() {
  const [selectedLayer, setSelectedLayer] = useState(1);
  const [hoveredLayer, setHoveredLayer] = useState<number | null>(null);
  const activeLayer = hoveredLayer ?? selectedLayer;

  return (
    <figure className="hnsw-figure">
      <figcaption>HNSW layers</figcaption>
      <div className="hnsw-diagram">
        <svg
          viewBox="0 0 276 216"
          role="img"
          aria-label="Schematic of nested HNSW layers. The base graph has 48 points, the middle layer keeps 12 of them, and the top layer keeps 4 of those. Dashed lines trace the points shared by all three layers."
        >
          {sharedPoints.map(({ id, x, y }) => (
            <line key={id} className="hnsw-guide" x1={x} x2={x} y1={y} y2={y + 2 * layerHeight} />
          ))}
          {layers.map(({ level, pointCount }, index) => (
            <g key={level} transform={`translate(0 ${index * layerHeight})`} data-active={activeLayer === level}>
              <path className="hnsw-plane" d="M34 14H225L263 58H72Z" />
              {points.slice(0, pointCount).map(({ id, x, y }) => (
                <circle key={id} className="hnsw-point" cx={x} cy={y} r={level === 0 ? 2 : 2.7} />
              ))}
            </g>
          ))}
        </svg>
        <div className="hnsw-controls" role="group" aria-label="Highlight an HNSW layer">
          {layers.map(({ level, label }) => (
            <button
              key={level}
              type="button"
              aria-pressed={selectedLayer === level}
              data-active={activeLayer === level}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') setHoveredLayer(level);
              }}
              onPointerLeave={() => setHoveredLayer(null)}
              onClick={() => {
                setSelectedLayer(level);
                setHoveredLayer(null);
              }}
            >
              <span><strong>Layer {level}</strong><small>{label}</small></span>
            </button>
          ))}
        </div>
      </div>
      <p className="hnsw-instructions">Select a layer to highlight it.</p>
    </figure>
  );
}
