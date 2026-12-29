import type { Graph, Point } from '../app/components/dot-shapes';
import { areaConnections, areas, type Area } from './knowledge';

const strongestPerArea = 3;
const goldenAngle = 2.39996;

/** Evenly spread points on a globe of radius 1, in a spiral from top to bottom. */
function spiral(count: number) {
  return Array.from({ length: count }, (_, index): Point => {
    const y = 1 - (2 * (index + .5)) / count;
    const ring = Math.sqrt(1 - y * y);
    return [ring * Math.cos(index * goldenAngle), y, ring * Math.sin(index * goldenAngle)];
  });
}

const round = (point: number[]) => point.map((value) => +value.toFixed(3)) as Point;

/** Every area on a globe, with one dot per topic. Must-know topics are highlighted. */
export function worldGraph(): Graph {
  const strongest = areaConnections().sort((a, b) => b.count - a.count);
  const kept = new Set(areas.flatMap((_, index) => strongest.filter(({ from, to }) => from === index || to === index).slice(0, strongestPerArea)));
  const spots = spiral(areas.length);
  return {
    globe: true,
    nodes: areas.map(({ topics }, index) => ({
      at: round(spots[index].map((value) => value * .96)),
      dots: topics.length,
      strong: topics.filter(({ priority }) => priority === 'must').length,
    })),
    links: [...kept].map(({ from, to }) => [from, to]),
  };
}

/** One area's topics, pulled together by their links and pushed apart from everything else. */
export function areaGraph({ topics }: Area): Graph {
  const ids = topics.map(({ id }) => id);
  const pairs = new Set(topics.flatMap(({ links }, from) => links.flatMap((link) => {
    const to = ids.indexOf(link);
    return to < 0 || to === from ? [] : [`${Math.min(from, to)} ${Math.max(from, to)}`];
  })));
  const links = [...pairs].map((pair) => pair.split(' ').map(Number) as [number, number]);

  const spots = spiral(topics.length);
  const rounds = 260;
  for (let step = 0; step < rounds; step++) {
    const force = spots.map((point) => point.map((value) => -value * .35));
    const pull = (a: number, b: number, strength: (distance: number) => number) => {
      const between = spots[a].map((value, axis) => spots[b][axis] - value);
      const distance = Math.max(.05, Math.hypot(...between));
      between.forEach((value, axis) => {
        const amount = (value / distance) * strength(distance);
        force[a][axis] += amount;
        force[b][axis] -= amount;
      });
    };
    for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) pull(a, b, (distance) => -.028 / distance ** 2);
    for (const [a, b] of links) pull(a, b, (distance) => (distance - .3) * .8);
    const cooling = .1 * (1 - step / rounds);
    spots.forEach((point, index) => {
      const size = Math.max(1, Math.hypot(...force[index]));
      point.forEach((value, axis) => { point[axis] = value + (force[index][axis] / size) * cooling; });
    });
  }

  // Fill a wide, shallow box.
  const box = [1.25, .86, .5].map((half, axis) => {
    const values = spots.map((point) => point[axis]);
    const [low, high] = [Math.min(...values), Math.max(...values)];
    return { middle: (low + high) / 2, scale: (2 * half) / (high - low) };
  });
  return {
    nodes: topics.map(({ priority }, index) => ({
      at: round(spots[index].map((value, axis) => (value - box[axis].middle) * box[axis].scale)),
      dots: priority === 'must' ? 48 : 26,
      strong: priority === 'must' ? 1 : 0,
    })),
    links,
  };
}
