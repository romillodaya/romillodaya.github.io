/** Every shape is the same set of dots, stored as x, y, z and a highlight flag. */
export const DOTS = 3600;
const STRIDE = 4;

export type Shape = {
  dots: Float32Array;
  /** Camera angles in radians, and how far the view swings either side of them. */
  yaw: number;
  pitch: number;
  swing: number;
  /** Moves the shape's centre up or down. */
  lift: number;
  zoom: number;
};

function randomFrom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Collects dots, then repeats or trims them so that every shape has the same number. */
function collect(draw: (add: (x: number, y: number, z: number, highlight?: boolean) => void, random: () => number) => void) {
  const points: number[][] = [];
  const random = randomFrom(7);
  draw((x, y, z, highlight = false) => points.push([x, y, z, highlight ? 1 : 0]), random);
  // Shuffling makes the dots swarm between shapes instead of sliding across in blocks.
  for (let i = points.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [points[i], points[j]] = [points[j], points[i]];
  }
  const dots = new Float32Array(DOTS * STRIDE);
  for (let i = 0; i < DOTS; i++) dots.set(points[i % points.length], i * STRIDE);
  return dots;
}

function ball(add: (x: number, y: number, z: number, highlight?: boolean) => void, count: number, [cx, cy, cz]: number[], radius: number, highlight = false) {
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + .5)) / count;
    const ring = Math.sqrt(1 - y * y);
    const angle = i * 2.39996;
    add(cx + radius * ring * Math.cos(angle), cy + radius * y, cz + radius * ring * Math.sin(angle), highlight);
  }
}

/** Height of the sound wave at one spot. The pointer moves the source. */
export function waveHeight(x: number, z: number, time: number, sourceX: number, sourceZ: number) {
  const distance = Math.hypot(x - sourceX, z - sourceZ);
  return .27 * Math.sin(distance * 7 - time * 1.7) * Math.exp(-distance * .75) + .045 * Math.sin(x * 3.1 + time * .6);
}

function wave() {
  const columns = 75;
  const dots = new Float32Array(DOTS * STRIDE);
  for (let i = 0; i < DOTS; i++) {
    dots.set([-1.75 + (3.5 * (i % columns)) / (columns - 1), 0, -1.25 + (2.5 * Math.floor(i / columns)) / (DOTS / columns - 1), 0], i * STRIDE);
  }
  return dots;
}

/** A clear hit at 32 m/s and 47 degrees, slowed by air drag. The terminal speed of a shuttle is about 6.7 m/s. */
function shuttleFlight() {
  const path: number[][] = [];
  const step = .004;
  let x = -4.7;
  let y = 1.6;
  let vx = 32 * Math.cos(.82);
  let vy = 32 * Math.sin(.82);
  while (y > .25) {
    const drag = (9.81 * Math.hypot(vx, vy)) / 6.7 ** 2;
    vx -= drag * vx * step;
    vy -= (9.81 + drag * vy) * step;
    x += vx * step;
    y += vy * step;
    path.push([x, y, -1.9 + (3.6 * (x + 4.7)) / 8.9]);
  }
  return path;
}

function badminton() {
  return collect((add, random) => {
    const metre = 1 / 5.6;
    const line = (x1: number, z1: number, x2: number, z2: number) => {
      const count = Math.round(Math.hypot(x2 - x1, z2 - z1) * 9);
      for (let i = 0; i <= count; i++) add((x1 + ((x2 - x1) * i) / count) * metre, 0, (z1 + ((z2 - z1) * i) / count) * metre);
    };
    for (const z of [-3.05, -2.59, 2.59, 3.05]) line(-6.7, z, 6.7, z);
    for (const x of [-6.7, -5.94, -1.98, 1.98, 5.94, 6.7]) line(x, -3.05, x, 3.05);
    line(-6.7, 0, -1.98, 0);
    line(1.98, 0, 6.7, 0);
    for (let row = 0; row < 7; row++) for (let i = 0; i <= 50; i++) add(0, (.8 + row * .125) * metre, (-3.05 + i * .122) * metre);

    const flight = shuttleFlight();
    for (let i = 0; i < 620; i++) {
      const [x, y, z] = flight[Math.floor((i / 620) * flight.length)];
      const spread = () => (random() - .5) * .016;
      add(x * metre + spread(), y * metre + spread(), z * metre + spread(), true);
      if (i % 5 === 0) add(x * metre, 0, z * metre);
    }
    const [x, y, z] = flight[flight.length - 1].map((value) => value * metre);
    ball(add, 90, [x, y, z], .032, true);
    for (let i = 0; i < 160; i++) {
      const along = (i % 10) / 9;
      const angle = (Math.floor(i / 10) / 16) * Math.PI * 2;
      const radius = .03 + along * .045;
      add(x + radius * Math.cos(angle), y + .03 + along * .13, z + radius * Math.sin(angle), true);
    }
  });
}

function cells() {
  const layout = [
    [-1.02, .5, .3], [-.36, .62, .27], [.3, .52, .33], [.98, .56, .28],
    [-.74, -.08, .31], [.0, -.06, .29], [.72, -.1, .32],
    [-1.06, -.64, .26], [-.38, -.66, .3], [.32, -.68, .28], [1.02, -.66, .3],
  ];
  const picked = [2, 4, 9];
  return collect((add) => {
    layout.forEach(([cx, cy, radius], index) => {
      const edge = (angle: number) => radius * (1 + .1 * Math.sin(2 * angle + index * 1.7) + .06 * Math.sin(3 * angle + index * 2.9));
      for (let ring = 0; ring < 2; ring++) {
        for (let i = 0; i < 68; i++) {
          const angle = (i / 68) * Math.PI * 2 + ring * .046;
          const r = edge(angle) * (1 - ring * .07);
          add(cx + r * Math.cos(angle), cy + r * Math.sin(angle), ring * .05);
        }
      }
      ball(add, 82, [cx + .03 * Math.sin(index * 4), cy + .03 * Math.cos(index * 3), 0], radius * .4, picked.includes(index));
    });
  });
}

function alerts() {
  return collect((add, random) => {
    const causes = [[.95, .58, 0], [1.02, -.02, .1], [.92, -.6, -.05]];
    for (let strand = 0; strand < 48; strand++) {
      const [tx, ty, tz] = causes[Math.floor((strand / 48) * 3)];
      const x = -1.25 + random() * .55;
      const y = .92 - (strand / 47) * 1.84;
      const z = (random() - .5) * 1.1;
      ball(add, 8, [x, y, z], .016);
      for (let i = 1; i < 28; i++) {
        const t = i / 28;
        const ease = t * t * (3 - 2 * t);
        add(x + (tx - x) * t, y + (ty - y) * ease, z + (tz - z) * ease);
      }
    }
    for (const cause of causes) ball(add, 230, cause, .12, true);
  });
}

const graphNodes = [[93, 116], [211, 139], [73, 52], [225, 38], [169, 50], [103, 80], [253, 105], [26, 59], [62, 142], [245, 133], [284, 131], [156, 126], [178, 80], [109, 36], [59, 115], [78, 93], [285, 75], [125, 120], [189, 121], [23, 160], [43, 86], [159, 156], [207, 62], [256, 56]];
/** A greedy search from the far left. It stops at node 22, although node 23 is nearer to what it was looking for. */
const searchPath = [19, 14, 0, 17, 11, 18, 12, 22];
const nearest = 23;

function search() {
  return collect((add) => {
    const place = graphNodes.map(([x, y], i) => [(x - 154) / 118, (92 - y) / 104, .22 * Math.sin(i * 2.4)]);
    const flat = (a: number, b: number) => Math.hypot(graphNodes[a][0] - graphNodes[b][0], graphNodes[a][1] - graphNodes[b][1]);
    const join = (a: number, b: number, gap: number, highlight = false) => {
      const count = Math.round(Math.hypot(...place[a].map((value, axis) => value - place[b][axis])) / gap);
      for (let i = 0; i <= count; i++) {
        const [x, y, z] = place[a].map((value, axis) => value + ((place[b][axis] - value) * i) / count);
        add(x, y, z, highlight);
      }
    };
    const joined = new Set<string>();
    graphNodes.forEach((_, a) => {
      const closest = graphNodes.map((__, b) => b).filter((b) => b !== a).sort((b, c) => flat(a, b) - flat(a, c)).slice(0, 3);
      for (const b of closest) joined.add(a < b ? `${a} ${b}` : `${b} ${a}`);
    });
    for (const pair of joined) {
      const [a, b] = pair.split(' ').map(Number);
      join(a, b, .024);
    }
    searchPath.slice(1).forEach((node, i) => join(searchPath[i], node, .007, true));
    place.forEach((centre, i) => ball(add, 26, centre, .032, searchPath.includes(i)));
    ball(add, 90, place[22], .06, true);
    for (let i = 0; i < 90; i++) {
      const angle = (i / 90) * Math.PI * 2;
      add(place[nearest][0] + .1 * Math.cos(angle), place[nearest][1] + .1 * Math.sin(angle), place[nearest][2]);
    }
  });
}

function road() {
  return collect((add, random) => {
    for (let i = 0; i < 120; i++) {
      const x = -1.5 + (3 * i) / 119;
      const rough = x > -.1 && x < .65;
      for (let lane = 0; lane < 20; lane++) {
        add(x, (random() - .5) * (rough ? .3 : .02), -.42 + (.84 * lane) / 19, rough);
      }
    }
  });
}

/** In page order: the introduction, then the five projects. */
export function buildShapes(): Shape[] {
  return [
    { dots: wave(), yaw: -.35, pitch: .5, swing: .05, lift: .06, zoom: 1.45 },
    { dots: badminton(), yaw: .62, pitch: .32, swing: .42, lift: -.3, zoom: 1.1 },
    { dots: cells(), yaw: 0, pitch: .05, swing: .22, lift: 0, zoom: 1 },
    { dots: alerts(), yaw: .1, pitch: .08, swing: .28, lift: 0, zoom: 1 },
    { dots: search(), yaw: 0, pitch: .06, swing: .3, lift: 0, zoom: 1 },
    { dots: road(), yaw: -.55, pitch: .42, swing: .2, lift: 0, zoom: 1.15 },
  ];
}
