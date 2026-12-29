'use client';

import { useRef, type PointerEvent } from 'react';

const REACH = 320;

/** The letters nearest the pointer grow heavier. */
export function SwellText({ text }: { text: string }) {
  const letters = useRef<HTMLSpanElement>(null);

  function swell({ clientX, pointerType }: PointerEvent) {
    if (pointerType === 'touch') return;
    for (const letter of letters.current?.children ?? []) {
      const { left, width } = letter.getBoundingClientRect();
      const near = Math.max(0, 1 - Math.abs(clientX - left - width / 2) / REACH);
      (letter as HTMLElement).style.fontWeight = String(Math.round(300 + 500 * near));
    }
  }

  function settle() {
    for (const letter of letters.current?.children ?? []) (letter as HTMLElement).style.fontWeight = '';
  }

  return (
    <>
      <span className="visually-hidden">{text}</span>
      <span ref={letters} aria-hidden="true" onPointerMove={swell} onPointerLeave={settle}>
        {[...text].map((letter, index) => <span key={index}>{letter}</span>)}
      </span>
    </>
  );
}
