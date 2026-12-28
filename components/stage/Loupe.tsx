'use client';

import { useEffect, useRef } from 'react';
import type { ProductImage } from '@/lib/types';

const part = (v: number) => Math.max(0.02, Math.min(0.98, v));

/** A glass over the item. It follows the cursor or the finger; the arrow keys move it, too. */
export function Loupe({ view, onClose }: { view: ProductImage; onClose: () => void }) {
  const lens = useRef<HTMLSpanElement>(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const el = lens.current!;
    const area = el.closest<HTMLElement>('.piece')!;
    let at = { x: 0.5, y: 0.34 };
    const put = (x: number, y: number) => {
      at = { x: part(x), y: part(y) };
      el.style.setProperty('--lx', at.x.toFixed(4));
      el.style.setProperty('--ly', at.y.toFixed(4));
    };
    const follow = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && !e.buttons) return;
      const box = area.getBoundingClientRect();
      // Above the finger, so that the hand does not cover it.
      put((e.clientX - box.left) / box.width, (e.clientY - box.top - (e.pointerType === 'mouse' ? 0 : 74)) / box.height);
    };
    const press = (e: KeyboardEvent) => {
      const [dx, dy] = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key] ?? [0, 0];
      if (e.key === 'Escape') { e.preventDefault(); close.current(); return; }
      if ((!dx && !dy) || document.querySelector('dialog[open]') || (e.target as Element).closest?.('.below, input, select, textarea')) return;
      e.preventDefault();
      put(at.x + dx * 0.05, at.y + dy * 0.04);
    };
    put(at.x, at.y);
    area.addEventListener('pointermove', follow);
    area.addEventListener('pointerdown', follow);
    // Before the keys of the stage, which would go on to the next item.
    window.addEventListener('keydown', press, true);
    return () => {
      area.removeEventListener('pointermove', follow);
      area.removeEventListener('pointerdown', follow);
      window.removeEventListener('keydown', press, true);
    };
  }, []);

  return <span ref={lens} className="lens" aria-hidden="true" style={{ backgroundImage: `url("${view.src}"), radial-gradient(#86706f, #55444a)` }} />;
}
