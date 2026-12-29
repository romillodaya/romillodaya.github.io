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
  motion?: 'wave' | 'voice';
  /** Spots that the pointer can pick out. */
  places?: readonly Point[];
};

export type Point = [x: number, y: number, z: number];

/** A drawing made from data. */
export type Graph = {
  /** Nodes sit on a globe and their links arch over it. */
  globe?: boolean;
  /** `dots` is how many dots a node gets, and `strong` is how many of them are highlighted. */
  nodes: { at: Point; dots: number; strong: number }[];
  links: [number, number][];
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

const letters: Record<string, string[]> = {
  h: ['10000', '10000', '10110', '11001', '10001', '10001', '10001'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  l: ['01100', '00100', '00100', '00100', '00100', '00100', '01110'],
  o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
};

export const VOICE_CENTRE = -.42;

/** Written letters on top, and the sound they turn into underneath. */
function speech() {
  const word = [...'hello'];
  const loudness = [.45, .95, .7, .65, 1];
  const place = (index: number) => -1.04 + index * .52;
  return collect((add) => {
    word.forEach((letter, index) => {
      letters[letter].forEach((row, y) => [...row].forEach((on, x) => {
        if (on === '0') return;
        for (let i = 0; i < 9; i++) add(place(index) + (x - 2) * .076 + (i % 3 - 1) * .023, .86 - y * .076 + (Math.floor(i / 3) - 1) * .023, 0);
      }));
      for (let strand = 0; strand < 5; strand++) {
        const spread = (strand - 2) / 2;
        for (let i = 0; i < 16; i++) {
          const t = i / 15;
          add(place(index) + spread * (.1 + .13 * t * t), .3 - t * .3, .12 * spread * Math.sin(t * Math.PI));
        }
      }
    });
    for (let bar = 0; bar < 110; bar++) {
      const x = -1.32 + (2.64 * bar) / 109;
      const envelope = loudness.reduce((sum, level, index) => sum + level * Math.exp(-(((x - place(index)) / .17) ** 2)), 0);
      const reach = .025 + .4 * envelope * (.35 + .65 * Math.abs(Math.sin(bar * 1.9) * Math.cos(bar * .73)));
      const count = Math.max(1, Math.round(reach / .021));
      for (let i = -count; i <= count; i++) add(x, VOICE_CENTRE + (reach * i) / count, 0, true);
    }
  });
}

/** A block far too large to take in, and someone standing beside it. */
function proof() {
  return collect((add) => {
    const side = 14;
    const at = (i: number) => -.72 + (1.44 * i) / (side - 1);
    for (let x = 0; x < side; x++) for (let y = 0; y < side; y++) for (let z = 0; z < side; z++) add(at(x) - .15, at(y), at(z));
    ball(add, 60, [.98, -.57, .5], .035, true);
    for (let i = 0; i < 40; i++) add(.98 + .012 * Math.cos(i * 2.4), -.72 + (.11 * i) / 39, .5 + .012 * Math.sin(i * 2.4), true);
  });
}

/** The research loop, repeated. Six stops a turn, each turn higher and tighter than the one before. */
function loop() {
  const turns = 3;
  const at = (t: number): Point => {
    const angle = t * turns * Math.PI * 2;
    const radius = 1.12 - .72 * t;
    return [radius * Math.cos(angle), -.72 + 1.5 * t, radius * Math.sin(angle)];
  };
  return collect((add) => {
    for (let i = 0; i < 900; i++) add(...at(i / 899), i > 600);
    for (let stop = 0; stop <= turns * 6; stop++) {
      const [x, y, z] = at(stop / (turns * 6));
      ball(add, 90, [x, y, z], .055, stop >= turns * 4);
      for (let i = 0; i < 26; i++) add(x, -.86 + ((y + .8) * i) / 26, z);
    }
    for (let ring = 1; ring <= 3; ring++) for (let i = 0; i < ring * 60; i++) add(ring * .4 * Math.cos((i / (ring * 30)) * Math.PI), -.86, ring * .4 * Math.sin((i / (ring * 30)) * Math.PI));
  });
}

const GLOBE = .96;

export function graphShape({ globe = false, nodes, links }: Graph): Shape {
  const dots = collect((add) => {
    for (const { at, dots: count, strong } of nodes) {
      if (!globe) {
        ball(add, count, at, .012 + count * .0007, strong > 0);
        continue;
      }
      // One dot per item, spreading out from the node over the surface.
      const [x, y, z] = at.map((value) => value / GLOBE);
      const flat = Math.hypot(x, z);
      const [east, north] = [[z / flat, 0, -x / flat], [(-x * y) / flat, flat, (-z * y) / flat]];
      for (let i = 0; i < count; i++) {
        const reach = .034 * Math.sqrt(i + .5);
        const [a, b] = [reach * Math.cos(i * 2.39996), reach * Math.sin(i * 2.39996)];
        const spot = [x, y, z].map((value, axis) => value + a * east[axis] + b * north[axis]);
        const size = GLOBE / Math.hypot(...spot);
        add(spot[0] * size, spot[1] * size, spot[2] * size, i < strong);
      }
    }
    const used = nodes.reduce((sum, { dots: count }) => sum + count, 0);
    const lengths = links.map(([a, b]) => Math.hypot(...nodes[a].at.map((value, axis) => value - nodes[b].at[axis])));
    const gap = Math.max(.03, lengths.reduce((sum, length) => sum + length, 0) / (DOTS - used - links.length * 2));
    links.forEach(([a, b], index) => {
      const steps = Math.floor(lengths[index] / gap);
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const spot = nodes[a].at.map((value, axis) => value + (nodes[b].at[axis] - value) * t);
        const size = globe ? (GLOBE * (1 + .2 * lengths[index] * t * (1 - t))) / Math.hypot(...spot) : 1;
        add(spot[0] * size, spot[1] * size, spot[2] * size);
      }
    });
  });
  const places = nodes.map(({ at }) => at);
  return globe
    ? { dots, places, yaw: 0, pitch: .28, swing: 1.1, lift: 0, zoom: 1.02 }
    : { dots, places, yaw: 0, pitch: .08, swing: .4, lift: 0, zoom: .92 };
}

export type ShapeName = 'wave' | 'speech' | 'badminton' | 'cells' | 'alerts' | 'search' | 'road' | 'proof' | 'loop';

export const shapeBuilders: Record<ShapeName, () => Shape> = {
  wave: () => ({ dots: wave(), yaw: -.35, pitch: .5, swing: .05, lift: .06, zoom: 1.45, motion: 'wave' }),
  speech: () => ({ dots: speech(), yaw: 0, pitch: .05, swing: .26, lift: 0, zoom: .88, motion: 'voice' }),
  badminton: () => ({ dots: badminton(), yaw: .62, pitch: .32, swing: .42, lift: -.3, zoom: 1.1 }),
  cells: () => ({ dots: cells(), yaw: 0, pitch: .05, swing: .22, lift: 0, zoom: 1 }),
  alerts: () => ({ dots: alerts(), yaw: .1, pitch: .08, swing: .28, lift: 0, zoom: 1 }),
  search: () => ({ dots: search(), yaw: 0, pitch: .06, swing: .3, lift: 0, zoom: 1 }),
  road: () => ({ dots: road(), yaw: -.55, pitch: .42, swing: .2, lift: 0, zoom: 1.15 }),
  loop: () => ({ dots: loop(), yaw: .3, pitch: .3, swing: .6, lift: .06, zoom: .82 }),
  proof: () => ({ dots: proof(), yaw: .55, pitch: .3, swing: .25, lift: 0, zoom: .8 }),
};
