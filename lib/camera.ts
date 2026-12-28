/**
 * Camera maths for the shelf wall. Every layer moves between two boxes, linearly in one shared
 * progress value, so a single easing keeps items, shelves and the wall itself together.
 */
export type Box = { x: number; y: number; w: number; h: number };

export const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

/** Transform (origin 0 0) that draws an element lying at `home` where `seen` is. */
export const show = (seen: Box, home: Box) => `translate(${seen.x - home.x}px, ${seen.y - home.y}px) scale(${seen.w / home.w}, ${seen.h / home.h})`;

function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, s: number) => 3 * (1 - s) ** 2 * s * a + 3 * (1 - s) * s * s * b + s ** 3;
  return (x: number) => {
    let lo = 0, hi = 1;
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (at(x1, x2, mid) < x) lo = mid; else hi = mid; }
    return at(y1, y2, (lo + hi) / 2);
  };
}
const glide = bezier(0.5, 0, 0.1, 1);

/**
 * Easing for a zoom by factor `z` (below 1 when moving away). The picture has to grow by the same
 * factor in equal times to look like a camera move; plain easing would rush at the large end.
 */
export function zoomEase(z: number) {
  if (!CSS.supports('transition-timing-function', 'linear(0, 1)')) return 'cubic-bezier(.6, 0, .15, 1)';
  const steps = 44;
  const flat = Math.abs(z - 1) < 0.01;
  return `linear(${Array.from({ length: steps + 1 }, (_, i) => {
    const t = glide(i / steps);
    return +(flat ? t : (z ** t - 1) / (z - 1)).toFixed(4);
  }).join(', ')})`;
}