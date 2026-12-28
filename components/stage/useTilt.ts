'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { on } from '@/lib/site';

type Asks = { requestPermission?: () => Promise<'granted' | 'denied'> };
const limit = (v: number) => Math.max(-0.5, Math.min(0.5, v));

/**
 * A phone held in the hand moves the item and its shadow: `--rx` and `--ry` on the element, as the cursor does on a computer.
 * An iPhone wants to be asked first, and only after a touch: until then the state is `ask`.
 */
export function useTilt(root: React.RefObject<HTMLElement | null>) {
  const [state, setState] = useState<'off' | 'ask' | 'on'>('off');
  const stop = useRef<(() => void) | undefined>(undefined);

  const listen = useCallback(() => {
    if (stop.current) return;
    let base: [number, number] | null = null;
    let x = 0, y = 0;
    const read = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null || !root.current) return;
      const angle = screen.orientation?.angle ?? 0;
      const now: [number, number] = angle === 90 ? [e.beta, -e.gamma] : angle === 270 ? [-e.beta, e.gamma] : [e.gamma, e.beta];
      if (!base) { base = now; setState('on'); }
      // However the phone is held, that becomes the middle after a while. A jump is the sensor turning over, not the hand.
      for (const i of [0, 1] as const) base[i] = Math.abs(now[i] - base[i]) > 70 ? now[i] : base[i] + (now[i] - base[i]) * 0.012;
      x += (limit((now[0] - base[0]) / 34) - x) * 0.16;
      y += (limit((base[1] - now[1]) / 40) - y) * 0.16;
      root.current.style.setProperty('--ry', x.toFixed(3));
      root.current.style.setProperty('--rx', y.toFixed(3));
    };
    window.addEventListener('deviceorientation', read);
    stop.current = () => { window.removeEventListener('deviceorientation', read); stop.current = undefined; };
  }, [root]);

  useEffect(() => {
    if (!on('tilt') || !('DeviceOrientationEvent' in window) || !matchMedia('(hover: none)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if ((DeviceOrientationEvent as unknown as Asks).requestPermission) setState('ask');
    else listen();
    return () => stop.current?.();
  }, [listen]);

  const ask = () => {
    void (DeviceOrientationEvent as unknown as Asks).requestPermission?.().then((answer) => {
      if (answer === 'granted') listen();
      setState('off');
    }, () => setState('off'));
  };
  return { state, ask };
}
