'use client';

import { useEffect, useRef } from 'react';
import type { Spin as Frames } from '@/lib/types';

/**
 * The item as a full turn of pictures. The grip under it (`.turner`) turns it, or the arrow keys: the item itself
 * is pulled aside to see the next one. While it faces the front the sharp still picture stays on top and leans after the cursor.
 */
export function Spin({ spin, label, onTurn }: { spin: Frames; label: string; onTurn: (turned: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const report = useRef(onTurn);
  useEffect(() => { report.current = onTurn; });

  useEffect(() => {
    const el = canvas.current!;
    const area = el.closest<HTMLElement>('.piece')!;
    const grip = el.closest('.closeup')!.querySelector<HTMLElement>('.turner')!;
    const ctx = el.getContext('2d')!;
    const n = spin.count;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frames: (ImageBitmap | null)[] = Array(n).fill(null);
    let goal = 0, angle = 0, speed = 0, drawn = -1, raf = 0, dead = false, ready = false;
    let hold: { id: number; x: number; from: number; last: number } | null = null;

    const draw = () => {
      raf = 0;
      if (dead || !ready) return;
      if (!hold && Math.abs(speed) > 0.01) { goal += speed; speed *= 0.94; }
      angle += (goal - angle) * (calm ? 1 : hold ? 0.45 : 0.12);
      grip.style.setProperty('--turn', (angle / n).toFixed(4));
      const i = ((Math.round(angle) % n) + n) % n;
      const picture = frames[i];
      if (i !== drawn && picture) {
        drawn = i;
        ctx.clearRect(0, 0, spin.w, spin.h);
        ctx.drawImage(picture, 0, 0);
        el.setAttribute('aria-valuenow', String(Math.round((i / n) * 360)));
        report.current(i !== 0);
      }
      if (hold || Math.abs(goal - angle) > 0.02 || Math.abs(speed) > 0.01) raf = requestAnimationFrame(draw);
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };

    let next = 0, done = 0;
    const load = async () => {
      while (!dead && next < n) {
        const i = next++;
        try {
          const res = await fetch(`${spin.base}/${String(i).padStart(2, '0')}.webp`);
          if (!res.ok) throw new Error(String(res.status));
          frames[i] = await createImageBitmap(await res.blob());
        } catch { /* a missing picture is skipped: the previous one stays */ }
        if (dead) { frames[i]?.close(); return; }
        if (++done === n) { ready = true; area.dataset.turns = ''; wake(); }
      }
    };
    // After the camera has stopped.
    const start = setTimeout(() => { for (let i = 0; i < 6; i++) void load(); }, 700);

    const down = (e: PointerEvent) => {
      if (!ready || (e.pointerType === 'mouse' && e.button !== 0)) return;
      hold = { id: e.pointerId, x: e.clientX, from: angle, last: e.clientX };
      goal = angle;
      speed = 0;
      grip.setPointerCapture(e.pointerId);
      area.dataset.held = '';
      wake();
    };
    const move = (e: PointerEvent) => {
      if (hold?.id === e.pointerId) {
        goal = hold.from + ((e.clientX - hold.x) / grip.clientWidth) * n * 0.75;
        speed = ((e.clientX - hold.last) / grip.clientWidth) * n * 0.4;
        hold.last = e.clientX;
        wake();
      }
    };
    const up = (e: PointerEvent) => {
      if (hold?.id !== e.pointerId) return;
      // A tap turns it by a quarter.
      if (e.type === 'pointerup' && Math.abs(e.clientX - hold.x) < 4) { goal = Math.round(hold.from) + n / 4; speed = 0; }
      hold = null;
      delete area.dataset.held;
      wake();
    };
    const press = (e: KeyboardEvent) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step || !ready) return;
      e.preventDefault();
      goal = Math.round(goal) + step * 2;
      speed = 0;
      wake();
    };
    grip.addEventListener('pointerdown', down);
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
    el.addEventListener('keydown', press);
    return () => {
      dead = true;
      clearTimeout(start);
      cancelAnimationFrame(raf);
      frames.forEach((f) => f?.close());
      delete area.dataset.turns;
      delete area.dataset.held;
      grip.removeEventListener('pointerdown', down);
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      el.removeEventListener('keydown', press);
    };
  }, [spin]);

  const [left, top, width, height] = spin.at.map((v) => `${v * 100}%`);
  return <canvas ref={canvas} className="spin" width={spin.w} height={spin.h} style={{ left, top, width, height }} tabIndex={0} role="slider" aria-label={label} aria-valuemin={0} aria-valuemax={360} aria-valuenow={0} />;
}
