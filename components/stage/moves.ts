import { boxOf, show, zoomEase, type Box } from '@/lib/camera';

/** What was on screen right before React changed the page: moves start from there, also when they interrupt each other. */
export type Snap = { y: number; parts: Map<string, Box>; walls: Map<string, string> };

export const partOf = (el: Element, name: string) => el.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
export const cellOf = (wall: Element, id: string) => wall.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
const figureOf = (closeup: Element, id: string) => closeup.querySelector<HTMLElement>(`[data-fig="${CSS.escape(id)}"]`);
const figures = (closeup: Element) => [...closeup.querySelectorAll<HTMLElement>('[data-fig]')];
const parts = (el: Element) => [...el.querySelectorAll<HTMLElement>('[data-part]')];
const keyOf = (figure: HTMLElement, part: HTMLElement) => `${figure.dataset.fig}/${part.dataset.part}`;
const moved = (transform: string | undefined) => (transform && transform !== 'none' ? transform : null);

export const snapshot = (stage: HTMLElement): Snap => ({
  y: window.scrollY,
  parts: new Map([...stage.querySelectorAll('.closeup')].flatMap(figures).flatMap((f) => parts(f).map((p) => [keyOf(f, p), boxOf(p)] as const))),
  walls: new Map([...stage.querySelectorAll<HTMLElement>('[data-wall]')].map((w) => [w.dataset.wall!, getComputedStyle(w).transform] as const)),
});

/** Places `wall` so that the item of `cell` is seen at `box` (same bottom centre). */
function lookAt(wall: HTMLElement, cell: HTMLElement, box: Box, z: number) {
  const w = boxOf(wall);
  const i = boxOf(partOf(cell, 'item'));
  const x = box.x + box.w / 2 - w.x - z * (i.x + i.w / 2 - w.x);
  const y = box.y + box.h - w.y - z * (i.y + i.h - w.y);
  return `translate(${x}px, ${y}px) scale(${z})`;
}

/** Title and corner links do not fly with the camera: they step aside first and come back last. */
const titles = (wall: HTMLElement, out: boolean, delay = 0) => [...wall.querySelectorAll('.wall__head, .corners')].map((el) => el.animate(
  out ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }],
  { delay, duration: out ? 140 : 640, fill: 'both' },
));

/** Shelves near the window, without the ones that carry the move. */
const others = (wall: HTMLElement, keep: HTMLElement[]) => [...wall.querySelectorAll<HTMLElement>('[data-id]')].filter((c) => {
  const box = boxOf(c);
  return !keep.includes(c) && box.y < innerHeight * 1.6 && box.y + box.h > innerHeight * -0.6;
});

/** The camera goes from the wall to one item, or back to the wall. */
export function zoom(wall: HTMLElement, closeup: HTMLElement, id: string, snap: Snap, inward: boolean): Animation[] {
  const cell = cellOf(wall, id)!;
  const at = boxOf(cell);
  const pitch = at.w + (parseFloat(getComputedStyle(cell.parentElement!).columnGap) || 0);
  const small = boxOf(partOf(cell, 'item'));
  const big = boxOf(partOf(figureOf(closeup, id)!, 'item'));
  const z = big.w / small.w;
  const timing: KeyframeAnimationOptions = { duration: inward ? 460 : 400, easing: zoomEase(inward ? z : 1 / z), fill: 'both' };
  const run = titles(wall, inward);
  const row: HTMLElement[] = [];

  for (const figure of figures(closeup)) {
    const own = cellOf(wall, figure.dataset.fig!);
    if (!own) continue;
    // Neighbours start from the next shelf of the same row, wherever they really stand.
    const from = boxOf(own);
    const dx = at.x + Number(figure.dataset.at) * pitch - from.x;
    const dy = at.y - from.y;
    const inRow = Math.abs(dx) < 2 && Math.abs(dy) < 2;
    if (inRow) { own.style.visibility = 'hidden'; row.push(own); }
    for (const part of parts(figure)) {
      const home = boxOf(part);
      const there = boxOf(partOf(own, part.dataset.part!));
      const seen = snap.parts.get(keyOf(figure, part));
      const near = { transform: seen ? show(seen, home) : 'none', opacity: 1 };
      const far = { transform: show({ ...there, x: there.x + dx, y: there.y + dy }, home), opacity: inRow ? 1 : 0 };
      const frames = inward ? [seen ? near : far, { transform: 'none', opacity: 1 }] : [near, far];
      // The glow has its own opacity: only the chosen item is lit.
      run.push(part.animate(part.dataset.part === 'glow' ? frames.map(({ transform }) => ({ transform })) : frames, timing));
    }
  }

  const close = lookAt(wall, cell, big, z);
  const was = moved(snap.walls.get(wall.dataset.wall!));
  run.push(wall.animate(inward ? [{ transform: was ?? 'none' }, { transform: close }] : [{ transform: was ?? close }, { transform: 'none' }], timing));
  for (const c of others(wall, row)) {
    run.push(c.animate(inward ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: inward ? 280 : 400, easing: inward ? 'ease-in' : 'ease-out', fill: 'both' }));
  }

  if (inward) {
    // A shelf already lit by the cursor stays lit; one opened by touch or keyboard lights up on the way.
    for (const name of ['.shelf__lit', '.glow']) {
      const lit = figureOf(closeup, id)!.querySelector(name)!;
      run.push(lit.animate([{ opacity: getComputedStyle(cell.querySelector(name)!).opacity }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }));
    }
  } else {
    cell.dataset.lit = '';
  }
  return run;
}

/** From one item to the next: the row slides past. */
export function pan(closeup: HTMLElement, snap: Snap): Animation[] {
  const timing: KeyframeAnimationOptions = { duration: 640, easing: 'cubic-bezier(.45, 0, .1, 1)' };
  const row = figures(closeup).map((figure) => {
    const now = boxOf(partOf(figure, 'item'));
    const seen = snap.parts.get(`${figure.dataset.fig}/item`);
    const dx = seen ? seen.x + seen.w / 2 - now.x - now.w / 2 : NaN;
    // On a short shelf the item that leaves on one side is the next one on the other: it must not cross the window.
    return { figure, dx, slides: Math.abs(dx) < innerWidth * 1.2 };
  });
  const shift = row.find((f) => f.slides && f.dx)?.dx;
  return row.flatMap(({ figure, slides }) => {
    if (!slides && shift === undefined) return [figure.animate([{ opacity: 0 }, { opacity: 1 }], timing)];
    return parts(figure).map((part) => part.animate([
      { transform: slides ? show(snap.parts.get(keyOf(figure, part))!, boxOf(part)) : `translateX(${shift}px)` }, { transform: 'none' },
    ], timing));
  });
}

/** From the first wall into a section, or back: in to the item both walls share, then out to the other wall. */
export function dive(a: HTMLElement, b: HTMLElement, id: string): Animation[] | null {
  const from = cellOf(a, id);
  const to = cellOf(b, id);
  if (!from || !to) return null;
  const near = boxOf(partOf(from, 'item'));
  const next = boxOf(partOf(to, 'item'));
  if (near.y + near.h < 80 || near.y > innerHeight - 40) return null;

  const W = document.documentElement.clientWidth;
  const H = innerHeight;
  const z = Math.min(2.3, (W * 0.62) / near.w, (H * 0.56) / near.h);
  const meet = { x: W / 2 - (near.w * z) / 2, y: H * 0.68 - near.h * z, w: near.w * z, h: near.h * z };
  const back = meet.w / next.w;
  const [inTime, outTime] = [460, 600];
  from.dataset.lit = '';
  to.dataset.lit = '';

  return [
    ...titles(a, true),
    a.animate([{ transform: 'none' }, { transform: lookAt(a, from, meet, z) }], { duration: inTime, easing: zoomEase(z), fill: 'both' }),
    ...others(a, [from]).map((c) => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: inTime * 0.8, easing: 'ease-in', fill: 'both' })),
    a.animate([{ opacity: 1 }, { opacity: 0 }], { delay: inTime, duration: 1, fill: 'forwards' }),
    ...titles(b, false, inTime),
    b.animate([{ opacity: 0 }, { opacity: 0 }], { duration: inTime }),
    b.animate([{ transform: lookAt(b, to, meet, back) }, { transform: 'none' }], { delay: inTime, duration: outTime, easing: zoomEase(1 / back), fill: 'both' }),
    ...others(b, [to]).map((c, i) => c.animate([{ opacity: 0 }, { opacity: 1 }], { delay: inTime + 40 + Math.min(i, 12) * 24, duration: 380, easing: 'ease-out', fill: 'both' })),
  ];
}

/** Same shelves, other things on them. */
export function swap(a: HTMLElement | null, b: HTMLElement): Animation[] {
  const cells = [...b.querySelectorAll<HTMLElement>('[data-id]')].slice(0, 20);
  return [
    ...(a ? [a.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'both' })] : []),
    b.animate([{ opacity: 0 }, { opacity: 1 }], { delay: a ? 60 : 0, duration: 320, easing: 'ease-out', fill: 'both' }),
    ...cells.map((c, i) => partOf(c, 'item').animate([{ transform: 'translateY(-14px)' }, { transform: 'none' }], { delay: 60 + i * 26, duration: 460, easing: 'cubic-bezier(.2, .7, .1, 1)', fill: 'backwards' })),
  ];
}

export const appear = (el: HTMLElement): Animation[] => [el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 340, easing: 'ease-out', fill: 'both' })];
