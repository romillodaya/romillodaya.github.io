'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { DOTS, shapeBuilders, VOICE_CENTRE, waveHeight, type ShapeName } from './dot-shapes';

const MORPH_MS = 1300;
/** The dots come to rest this long after the last scroll or pointer movement. */
const REST_AFTER_MS = 5000;
const SHADES = 5;

const ease = (t: number) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** Draws one field of dots. With several shapes, it takes the next one as each `[data-step]` inside `root` scrolls into view. */
export function useDots(names: readonly ShapeName[], root?: RefObject<HTMLElement | null>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const order = names.join(' ');

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const shapes = order.split(' ').map((name) => shapeBuilders[name as ShapeName]());
    const steps = [...(root?.current?.querySelectorAll<HTMLElement>('[data-step]') ?? [])];
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const current = new Float32Array(shapes[0].dots);
    const from = new Float32Array(current);
    const camera = { yaw: shapes[0].yaw, pitch: shapes[0].pitch, lift: 0, zoom: shapes[0].zoom };
    let cameraFrom = { ...camera };
    let active = 0;
    let morphStart = -Infinity;
    let pointer = { x: 0, y: 0 };
    const view = { x: 0, y: 0 };
    let clock = 0;
    let last = 0;
    let lastActivity = performance.now();
    let frame = 0;
    let width = 0;
    let height = 0;
    let colours = { dot: '', highlight: '' };

    function readColours() {
      const style = getComputedStyle(document.documentElement);
      colours = { dot: style.getPropertyValue('--accent').trim(), highlight: style.getPropertyValue('--highlight').trim() };
    }

    function wake() {
      lastActivity = performance.now();
      if (!frame) {
        last = lastActivity;
        frame = requestAnimationFrame(draw);
      }
    }

    function resize() {
      const ratio = Math.min(devicePixelRatio, 2);
      width = canvas!.clientWidth;
      height = canvas!.clientHeight;
      canvas!.width = width * ratio;
      canvas!.height = height * ratio;
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
      wake();
    }

    function chooseStep() {
      const line = innerHeight * (innerWidth <= 760 ? .8 : .6);
      let next = 0;
      steps.forEach((step, i) => { if (step.getBoundingClientRect().top < line) next = i; });
      if (next !== active) {
        active = next;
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
      // Slow to a stop instead of freezing.
      const energy = still.matches ? 0 : Math.max(0, Math.min(1, (REST_AFTER_MS - (now - lastActivity)) / 1200));
      clock += (elapsed / 1000) * energy;
      const progress = still.matches ? 1 : Math.min(1, (now - morphStart) / MORPH_MS);
      if (!still.matches) {
        view.x += (pointer.x - view.x) * .06;
        view.y += (pointer.y - view.y) * .06;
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
        const sx = width / 2 + rx * scale * perspective;
        const sy = height / 2 - ry * scale * perspective;
        const shade = Math.max(0, Math.min(SHADES - 1, Math.floor(((depth + 1.3) / 2.6) * SHADES)));
        const radius = Math.max(.7, scale * .0048 * perspective ** 2);
        const path = paths[shade + (current[at + 3] > .5 ? SHADES : 0)];
        path.moveTo(sx + radius, sy);
        path.arc(sx, sy, radius, 0, Math.PI * 2);
      }

      context!.clearRect(0, 0, width, height);
      paths.forEach((path, i) => {
        const highlighted = i >= SHADES;
        context!.globalAlpha = highlighted ? 1 : .32 + .68 * ((i % SHADES) / (SHADES - 1));
        context!.fillStyle = highlighted ? colours.highlight : colours.dot;
        context!.fill(path);
      });

      const resting = energy === 0 && progress >= 1 && Math.abs(pointer.x - view.x) + Math.abs(pointer.y - view.y) < .002;
      frame = resting || (still.matches && progress >= 1) ? 0 : requestAnimationFrame(draw);
    }

    function movePointer(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      pointer = { x: (event.clientX / innerWidth) * 2 - 1, y: (event.clientY / innerHeight) * 2 - 1 };
      wake();
    }

    readColours();
    const themeObserver = new MutationObserver(() => { readColours(); wake(); });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);
    addEventListener('scroll', chooseStep, { passive: true });
    addEventListener('pointermove', movePointer, { passive: true });
    chooseStep();

    return () => {
      cancelAnimationFrame(frame);
      themeObserver.disconnect();
      sizeObserver.disconnect();
      removeEventListener('scroll', chooseStep);
      removeEventListener('pointermove', movePointer);
    };
  }, [order, root]);

  return canvasRef;
}
