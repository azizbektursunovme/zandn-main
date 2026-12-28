import { useEffect, useEffectEvent } from 'react';

/** Calls `draw` once per frame while the page scrolls or the window changes, and once at the start. */
export function useScroll(draw: () => void) {
  const run = useEffectEvent(draw);
  useEffect(() => {
    let frame = 0;
    const ask = () => { frame ||= requestAnimationFrame(() => { frame = 0; run(); }); };
    run();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', ask); window.removeEventListener('resize', ask); };
  }, []);
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
