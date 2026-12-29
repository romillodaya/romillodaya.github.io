import { DOTS, VOICE_CENTRE, waveHeight, type Shape } from './dot-shapes';

const MORPH_MS = 1300;
/** The dots come to rest this long after the last scroll or pointer movement. */
const REST_AFTER_MS = 5000;
const SHADES = 5;
/** Dots within this many pixels of the pointer move aside. */
const PARTING = 120;
/** How close the pointer must come to a named place, in pixels. */
const PLACE_REACH = 44;

const ease = (t: number) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export type DotOptions = {
  /** Holds the `[data-step]` elements. Each one brings in the next shape as it scrolls into view. */
  root?: HTMLElement | null;
  onStep?: (index: number) => void;
  /** Reports which of the shape's places is under the pointer, and where it is on the canvas. */
  onPlace?: (index: number | null, x: number, y: number) => void;
  /** Keeps the dots still until the pointer or focus is on the nearest `[data-hover]` element. */
  onlyOnHover?: boolean;
};

/** Draws one field of dots that parts around the pointer. Returns a function that stops it. */
export function startDots(canvas: HTMLCanvasElement, shapes: readonly Shape[], { root, onStep, onPlace, onlyOnHover = false }: DotOptions = {}) {
  const available = canvas.getContext('2d');
  if (!available) return () => {};
  const context = available;

  const steps = [...(root?.querySelectorAll<HTMLElement>('[data-step]') ?? [])];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const current = new Float32Array(shapes[0].dots);
  const from = new Float32Array(current);
  if (!onlyOnHover) {
    // The first shape gathers itself out of a loose cloud.
    for (let i = 0; i < from.length; i += 4) {
      from[i] += Math.sin(i * 12.9) * .35;
      from[i + 1] += Math.sin(i * 7.7) * .35;
      from[i + 2] += Math.sin(i * 3.1) * .35;
    }
  }
  const camera = { yaw: shapes[0].yaw, pitch: shapes[0].pitch, lift: 0, zoom: shapes[0].zoom };
  let cameraFrom = { ...camera };
  let active = 0;
  let morphStart = onlyOnHover ? -Infinity : performance.now();
  let pointer = { x: 0, y: 0 };
  const view = { x: 0, y: 0 };
  const cursor = { x: -999, y: -999, inside: false, push: 0 };
  let visible = false;
  let hovered = false;
  let place = -1;
  let clock = 0;
  let last = 0;
  let lastActivity = performance.now();
  let frame = 0;
  let width = 0;
  let height = 0;
  let colours = { dot: '', highlight: '' };

  function readColours() {
    const style = getComputedStyle(canvas);
    colours = { dot: style.getPropertyValue('--accent').trim(), highlight: style.getPropertyValue('--highlight').trim() };
  }

  function wake() {
    const now = performance.now();
    // A still figure draws a single frame, for example after a resize.
    lastActivity = onlyOnHover && !hovered ? -Infinity : now;
    if (!frame && visible) {
      last = now;
      frame = requestAnimationFrame(draw);
    }
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    visible = true;
    wake();
  }

  function chooseStep() {
    const line = innerHeight * (innerWidth <= 760 ? .8 : .6);
    let next = 0;
    steps.forEach((step, i) => { if (step.getBoundingClientRect().top < line) next = i; });
    if (next !== active) {
      active = next;
      onStep?.(next);
      from.set(current);
      cameraFrom = { ...camera };
      morphStart = performance.now();
    }
    wake();
  }

  function draw(now: number) {
    const shape = shapes[active];
    const elapsed = Math.min(now - last, 50);
    last = now;
    readColours();
    if (hovered) lastActivity = now;
    // Slow to a stop instead of freezing.
    const energy = still.matches ? 0 : Math.max(0, Math.min(1, (REST_AFTER_MS - (now - lastActivity)) / 1200));
    // Hold still while the pointer is on a place, so that it can be read and clicked.
    clock += place < 0 ? (elapsed / 1000) * energy : 0;
    const progress = still.matches ? 1 : Math.min(1, (now - morphStart) / MORPH_MS);
    if (!still.matches) {
      view.x += (pointer.x - view.x) * .06;
      view.y += (pointer.y - view.y) * .06;
      cursor.push += ((cursor.inside && !shape.places ? 1 : 0) - cursor.push) * .1;
    }

    const turn = ease(progress);
    camera.yaw = cameraFrom.yaw + (shape.yaw - cameraFrom.yaw) * turn;
    camera.pitch = cameraFrom.pitch + (shape.pitch - cameraFrom.pitch) * turn;
    camera.lift = cameraFrom.lift + (shape.lift - cameraFrom.lift) * turn;
    camera.zoom = cameraFrom.zoom + (shape.zoom - cameraFrom.zoom) * turn;
    const yaw = camera.yaw + shape.swing * Math.sin(clock * .5) * turn + view.x * .22;
    const pitch = camera.pitch + view.y * .12;
    const [sinYaw, cosYaw, sinPitch, cosPitch] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const scale = Math.min(width / 2.75, height / 2.05) * camera.zoom;

    const paths = Array.from({ length: SHADES * 2 }, () => new Path2D());
    for (let i = 0; i < DOTS; i++) {
      const at = i * 4;
      const x = shape.dots[at];
      const z = shape.dots[at + 2];
      let y = shape.dots[at + 1];
      let highlight = shape.dots[at + 3];
      if (shape.motion === 'wave') {
        y = waveHeight(x, z, clock, .35 + view.x * .8, view.y * .6);
        highlight = y > .15 ? 1 : 0;
      } else if (shape.motion === 'voice' && highlight) {
        y = VOICE_CENTRE + (y - VOICE_CENTRE) * (.72 + .38 * Math.sin(clock * 3.2 - x * 5));
      }
      const delay = ((i * 37) % 100) / 100 * .3;
      const t = progress >= 1 ? 1 : ease(Math.max(0, Math.min(1, (progress - delay) / .7)));
      current[at] = from[at] + (x - from[at]) * t;
      current[at + 1] = from[at + 1] + (y - from[at + 1]) * t;
      current[at + 2] = from[at + 2] + (z - from[at + 2]) * t;
      current[at + 3] = from[at + 3] + (highlight - from[at + 3]) * t;

      const px = current[at];
      const py = current[at + 1] + camera.lift;
      const pz = current[at + 2];
      const rx = px * cosYaw + pz * sinYaw;
      const turned = pz * cosYaw - px * sinYaw;
      const ry = py * cosPitch - turned * sinPitch;
      const depth = turned * cosPitch + py * sinPitch;
      const perspective = 3.6 / (3.6 - depth);
      let sx = width / 2 + rx * scale * perspective;
      let sy = height / 2 - ry * scale * perspective;
      const away = Math.hypot(sx - cursor.x, sy - cursor.y);
      if (away < PARTING && away > 0) {
        const push = (1 - away / PARTING) ** 2 * 46 * cursor.push;
        sx += ((sx - cursor.x) / away) * push;
        sy += ((sy - cursor.y) / away) * push;
      }
      const shade = Math.max(0, Math.min(SHADES - 1, Math.floor(((depth + 1.3) / 2.6) * SHADES)));
      const radius = Math.max(.7, scale * .0048 * perspective ** 2);
      const path = paths[shade + (current[at + 3] > .5 ? SHADES : 0)];
      path.moveTo(sx + radius, sy);
      path.arc(sx, sy, radius, 0, Math.PI * 2);
    }

    context.clearRect(0, 0, width, height);
    paths.forEach((path, i) => {
      const highlighted = i >= SHADES;
      context.globalAlpha = highlighted ? 1 : .32 + .68 * ((i % SHADES) / (SHADES - 1));
      context.fillStyle = highlighted ? colours.highlight : colours.dot;
      context.fill(path);
    });

    if (shape.places) {
      let nearest = PLACE_REACH;
      let found = -1;
      let [foundX, foundY] = [0, 0];
      shape.places.forEach(([x, y, z], index) => {
        const lifted = y + camera.lift;
        const turned = z * cosYaw - x * sinYaw;
        const depth = turned * cosPitch + lifted * sinPitch;
        const perspective = 3.6 / (3.6 - depth);
        const sx = width / 2 + (x * cosYaw + z * sinYaw) * scale * perspective;
        const sy = height / 2 - (lifted * cosPitch - turned * sinPitch) * scale * perspective;
        // Places at the front win over places behind them.
        const away = Math.hypot(sx - cursor.x, sy - cursor.y) - depth * 14;
        if (cursor.inside && away < nearest) [nearest, found, foundX, foundY] = [away, index, sx, sy];
      });
      if (found >= 0 || place >= 0) onPlace?.(found < 0 ? null : found, foundX, foundY);
      place = found;
    }

    const resting = energy === 0 && progress >= 1 && Math.abs(pointer.x - view.x) + Math.abs(pointer.y - view.y) < .002;
    frame = !visible || resting || (still.matches && progress >= 1) ? 0 : requestAnimationFrame(draw);
  }

  function movePointer(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    const box = canvas.getBoundingClientRect();
    cursor.x = event.clientX - box.left;
    cursor.y = event.clientY - box.top;
    cursor.inside = cursor.x > 0 && cursor.x < box.width && cursor.y > 0 && cursor.y < box.height && !still.matches;
    pointer = { x: (event.clientX / innerWidth) * 2 - 1, y: (event.clientY / innerHeight) * 2 - 1 };
    wake();
  }

  function enter() {
    hovered = true;
    wake();
  }

  function leave() {
    hovered = false;
    cursor.inside = false;
    wake();
    // Settle soon after the pointer has gone.
    lastActivity = performance.now() - REST_AFTER_MS + 1200;
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  const host = canvas.closest<HTMLElement>('[data-hover]');
  if (onlyOnHover) {
    host?.addEventListener('pointerenter', enter, { signal });
    host?.addEventListener('pointermove', movePointer, { passive: true, signal });
    host?.addEventListener('pointerleave', leave, { signal });
    host?.addEventListener('focusin', enter, { signal });
    host?.addEventListener('focusout', leave, { signal });
  } else {
    addEventListener('pointermove', movePointer, { passive: true, signal });
  }
  if (steps.length) addEventListener('scroll', chooseStep, { passive: true, signal });

  const themeObserver = new MutationObserver(wake);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) wake();
  });
  viewObserver.observe(canvas);
  if (steps.length) chooseStep();

  return () => {
    cancelAnimationFrame(frame);
    listeners.abort();
    themeObserver.disconnect();
    sizeObserver.disconnect();
    viewObserver.disconnect();
  };
}
