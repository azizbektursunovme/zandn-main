'use client';

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

type Drag = {
  /** Selector of what keeps its own touch: a drag never starts there. */
  not?: string;
  /** For a place that scrolls by itself under a finger. */
  mouseOnly?: boolean;
  can?: () => boolean;
  start?: () => void;
  move: (dx: number) => void;
  /** `speed` in pixels per millisecond. */
  end: (dx: number, speed: number) => void;
};

/** Sideways drag with the mouse or a finger. A click stays a click, a finger going up or down still scrolls the page. */
export function useDrag(ref: RefObject<HTMLElement | null>, now: Drag) {
  const drag = useRef(now);
  useEffect(() => { drag.current = now; });

  useEffect(() => {
    const el = ref.current!;
    let hold: { id: number; x: number; y: number; on: boolean; last: number; at: number; speed: number } | null = null;
    let moved = false;

    const down = (e: PointerEvent) => {
      const d = drag.current;
      const mouse = e.pointerType === 'mouse';
      moved = false;
      if (hold?.on || !e.isPrimary || (mouse ? e.button !== 0 : d.mouseOnly || el.hasAttribute('data-zoomed')) || el.closest('[inert]')) return;
      if ((e.target as Element).closest(`input, select, textarea${d.not ? `, ${d.not}` : ''}`) || d.can?.() === false) return;
      hold = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, last: e.clientX, at: e.timeStamp, speed: 0 };
    };
    const move = (e: PointerEvent) => {
      if (hold?.id !== e.pointerId) return;
      // Let go outside the window before the drag had begun.
      if (!hold.on && e.pointerType === 'mouse' && !(e.buttons & 1)) { hold = null; return; }
      const dx = e.clientX - hold.x;
      if (!hold.on) {
        const dy = Math.abs(e.clientY - hold.y);
        if (Math.abs(dx) < 6 && dy < 6) return;
        if (Math.abs(dx) <= dy) { hold = null; return; }
        hold.on = true;
        moved = true;
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = '';
        window.getSelection()?.removeAllRanges();
        drag.current.start?.();
      }
      const time = e.timeStamp - hold.at;
      if (time > 0) { hold.speed = 0.6 * ((e.clientX - hold.last) / time) + 0.4 * hold.speed; hold.last = e.clientX; hold.at = e.timeStamp; }
      drag.current.move(dx);
    };
    const up = (e: PointerEvent) => {
      if (hold?.id !== e.pointerId) return;
      const { on, x, at, speed } = hold;
      hold = null;
      if (!on) return;
      delete el.dataset.dragging;
      setTimeout(() => { moved = false; }, 60);
      // Held still before letting go: that is no throw.
      if (e.type === 'pointerup') drag.current.end(e.clientX - x, e.timeStamp - at > 90 ? 0 : speed);
      else drag.current.end(0, 0);
    };
    // The click that follows a drag would open what lies under the cursor.
    const click = (e: MouseEvent) => { if (moved && e.detail > 0) { e.preventDefault(); e.stopPropagation(); } };
    const own = (e: Event) => e.preventDefault();

    // While the page is magnified a finger moves the window over it, as anywhere else.
    const view = window.visualViewport;
    const look = () => { el.toggleAttribute('data-zoomed', !!view && view.scale > 1.01); };
    look();

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('click', click, true);
    el.addEventListener('dragstart', own);
    view?.addEventListener('resize', look);
    return () => {
      delete el.dataset.dragging;
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('click', click, true);
      el.removeEventListener('dragstart', own);
      view?.removeEventListener('resize', look);
    };
  }, [ref]);
}

/** Far enough, or a short quick throw: 1 is the next thing, -1 the one before, 0 stays. */
export const thrown = (dx: number, speed: number): 1 | -1 | 0 =>
  (Math.abs(dx) > 48 || (Math.abs(dx) > 16 && Math.abs(speed) > 0.35 && Math.sign(speed) === Math.sign(dx)) ? (dx < 0 ? 1 : -1) : 0);

/**
 * The things follow the hand and the next one comes. The style sheet reads `--drag` while `data-shifted` is set.
 * `place` names what is open; when it changes, the things stand in their places again. `null`: leave them where they are.
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, place: string | null, step: ((d: 1 | -1) => void) | undefined, not: string) {
  const spring = useRef<Animation>(undefined);
  const rest = () => {
    spring.current?.cancel();
    ref.current?.style.removeProperty('--drag');
    ref.current?.removeAttribute('data-shifted');
  };
  // In the layout phase: after the camera has noted where everything was, before it measures where it goes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { if (place !== null) rest(); }, [place]);
  useDrag(ref, {
    not,
    can: () => !!step,
    start() { rest(); ref.current!.dataset.shifted = ''; },
    move(dx) { ref.current!.style.setProperty('--drag', `${dx}px`); },
    end(dx, speed) {
      const to = thrown(dx, speed);
      if (to && step) { step(to); return; }
      const el = ref.current!;
      const from = el.style.getPropertyValue('--drag');
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !from) { rest(); return; }
      el.style.setProperty('--drag', '0px');
      spring.current = el.animate([{ '--drag': from }, { '--drag': '0px' }] as Keyframe[], { duration: 420, easing: 'cubic-bezier(.3, 1.3, .5, 1)' });
      spring.current.finished.then(rest, () => {});
    },
  });
}
