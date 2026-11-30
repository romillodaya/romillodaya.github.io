import styles from './research.module.css';

export function VCycle() {
  return (
    <figure className={styles.figure}>
      <svg viewBox="0 0 312 194" role="img" aria-labelledby="v-cycle-title" aria-describedby="v-cycle-description">
        <title id="v-cycle-title">A V-cycle through three HNSW layers</title>
        <desc id="v-cycle-description">Smooth on the base graph at layer zero. Restrict the residual through layer one to the coarsest layer, solve there, then interpolate the correction back up and smooth again on the base graph.</desc>
        <defs>
          <marker id="v-cycle-arrow" viewBox="0 0 8 8" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse">
            <path className={styles.arrow} d="M0 0L8 4L0 8Z" />
          </marker>
        </defs>

        <g className={styles.edge} markerEnd="url(#v-cycle-arrow)">
          <path d="M55 53L92 91" />
          <path d="M106 105L149 143" />
          <path d="M164 143L206 105" />
          <path d="M221 91L257 53" />
        </g>
        <g className={styles.node}>
          <circle cx="48" cy="46" r="5" />
          <circle cx="98" cy="98" r="5" />
          <circle cx="214" cy="98" r="5" />
          <circle cx="264" cy="46" r="5" />
        </g>
        <circle className={styles.highlight} cx="156" cy="150" r="6" />

        <g textAnchor="middle">
          <text x="48" y="26">Smooth</text>
          <text x="264" y="26">Smooth</text>
          <text x="156" y="51">Layer 0</text>
          <text x="156" y="103">Layer 1</text>
          <text x="47" y="128">Restrict</text>
          <text x="265" y="128">Interpolate</text>
          <text x="156" y="179">Layer 2 · coarse solve</text>
        </g>
      </svg>
      <figcaption>The cycle starts on the base graph, restricts the residual to coarser layers, and brings the correction back by interpolation.</figcaption>
    </figure>
  );
}

export function SearchPath() {
  return (
    <figure className={styles.figure}>
      <svg viewBox="0 0 312 194" role="img" aria-labelledby="search-path-title" aria-describedby="search-path-description">
        <title id="search-path-title">A search stops at a local minimum</title>
        <desc id="search-path-description">The solid path leads toward the query and stops. The dashed route starts at the stopping point and passes through a node farther from the query before reaching a closer neighbour.</desc>
        <defs>
          <marker id="search-path-arrow" viewBox="0 0 8 8" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse">
            <path className={styles.arrow} d="M0 0L8 4L0 8Z" />
          </marker>
        </defs>

        <g className={styles.edge} markerEnd="url(#search-path-arrow)">
          <path d="M37 107L79 80" />
          <path d="M94 77L145 84" />
        </g>
        <path className={styles.detour} d="M155 86L128 151L234 56" />
        <g className={styles.node}>
          <circle cx="30" cy="111" r="5" />
          <circle cx="86" cy="76" r="5" />
          <circle cx="155" cy="86" r="6" />
        </g>
        <circle className={styles.unvisited} cx="128" cy="151" r="5" />
        <circle className={styles.highlight} cx="234" cy="56" r="6" />
        <path className={styles.edge} d="M256 106H268M262 100V112" />

        <g textAnchor="middle">
          <text x="30" y="139">Start</text>
          <text x="151" y="64">Search stops</text>
          <text x="232" y="33">Closer neighbour</text>
          <text x="128" y="178">Farther step</text>
          <text x="262" y="132">Query</text>
        </g>
      </svg>
      <figcaption>Reaching the closer neighbour along the dashed route first means moving farther from the query.</figcaption>
    </figure>
  );
}
