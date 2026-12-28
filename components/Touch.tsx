'use client';

import { useEffect } from 'react';
import { setHour } from '@/lib/light';

const TARGETS = '.btn, .pill, .switch, .icon-btn, .chip, .filter-btn, .mini, .hud__sizes button';
/** The most a control leans towards the cursor, in pixels. */
const REACH = 5;

/** One listener for the whole page: the control under the cursor leans towards it and carries a spot of light. */
export function Touch() {
  // A page left open into the evening gets darker with it.
  useEffect(() => { const id = setInterval(setHour, 300_000); return () => clearInterval(id); }, []);
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let on: HTMLElement | null = null;
    const leave = () => { on?.style.removeProperty('translate'); on = null; };
    const move = (e: PointerEvent) => {
      const el = e.pointerType === 'mouse' && e.target instanceof Element ? e.target.closest<HTMLElement>(TARGETS) : null;
      if (el !== on) leave();
      if (!el || (el as HTMLButtonElement).disabled) return;
      on = el;
      const r = el.getBoundingClientRect();
      const [x, y] = [e.clientX - r.left, e.clientY - r.top];
      el.style.setProperty('--mx', `${x.toFixed(0)}px`);
      el.style.setProperty('--my', `${y.toFixed(0)}px`);
      if (!still.matches) el.style.setProperty('translate', `${((x / r.width - 0.5) * 2 * REACH).toFixed(1)}px ${((y / r.height - 0.5) * 2 * REACH * 0.7).toFixed(1)}px`);
    };
    document.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => { leave(); document.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); };
  }, []);
  return null;
}
