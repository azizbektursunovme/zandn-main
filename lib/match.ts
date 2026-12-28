import { isForSale } from './products';
import type { GroupKey, Product } from './types';

/** The shelves of an outfit, from the shoulders to the feet. */
export const OUTFIT = {
  ust: ['futbolka', 'polo', 'koylak', 'svitshot', 'kurtka'],
  past: ['jinsi', 'shim'],
  poyabzal: ['poyabzal'],
} as const satisfies Record<string, readonly GroupKey[]>;
export type Part = keyof typeof OUTFIT;
export const PARTS = Object.keys(OUTFIT) as Part[];

export const partOf = (p: Product): Part | null => PARTS.find((part) => (OUTFIT[part] as readonly GroupKey[]).includes(p.group)) ?? null;

/** Real items first, each group in shelf order. */
export const partItems = (products: Product[], part: Part) => {
  const all = products.filter((p) => partOf(p) === part);
  return [...all.filter(isForSale), ...all.filter((p) => !isForSale(p))];
};

function tone(p: Product) {
  const n = parseInt((p.colours[0]?.hex ?? '#888888').slice(1), 16);
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const hue = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  // Black, white, grey, beige, brown and dark blue go with everything; the rest speaks for itself.
  const sand = hue < 1 && (max < 0.62 || d < 0.35);
  return { light: (max + min) / 2, hue, loud: d > 0.16 && !sand && max > 0.34 };
}

/** How well two things look together by colour, 0–3. */
export function harmony(a: Product, b: Product) {
  const [x, y] = [tone(a), tone(b)];
  const far = Math.abs(x.light - y.light);
  if (x.loud && y.loud) { const h = Math.abs(x.hue - y.hue); return Math.min(h, 6 - h) < 0.5 ? 1.6 + far : 0.3; }
  if (x.loud || y.loud) return 2.3 + far * 0.4;
  return 1.3 + Math.min(1.5, far * 2.4);
}

/** Best things to wear with `with` for one part of the outfit. What can be bought goes before a sample. */
const best = (products: Product[], groups: readonly GroupKey[], worn: Product[]) => products
  .filter((p) => groups.includes(p.group) && !worn.includes(p))
  .map((p) => ({ p, score: worn.reduce((s, w) => s + harmony(p, w), 0) / Math.max(1, worn.length) + (isForSale(p) && p.stock > 0 ? 1.2 : 0) }))
  .sort((a, b) => b.score - a.score).map((x) => x.p);

/** Two or three things for an opened item: chosen by hand, or one for every other part of the outfit. */
export function goesWith(products: Product[], item: Product): Product[] {
  const chosen = (item.goes ?? []).flatMap((id) => products.find((p) => p.id === id) ?? []).slice(0, 3);
  if (chosen.length) return chosen;
  const own = partOf(item);
  const worn = [item];
  for (const part of PARTS) if (part !== own) { const [top] = best(products, OUTFIT[part], worn); if (top) worn.push(top); }
  if (own && worn.length < 4) { const [bag] = best(products, item.group === 'poyabzal' ? ['sumka'] : ['aksessuar', 'sumka'], worn); if (bag) worn.push(bag); }
  return worn.slice(1, 4);
}

/** A whole outfit around what is already chosen; `turn` gives the next good one. */
export function outfit(products: Product[], fixed: Partial<Record<Part, Product>>, turn = 0): Partial<Record<Part, Product>> {
  const out = { ...fixed };
  for (const [i, part] of PARTS.entries()) {
    if (out[part]) continue;
    const worn = Object.values(out).filter((p) => p !== undefined);
    const list = best(products, OUTFIT[part], worn);
    if (list.length) out[part] = list[(turn * (i + 1)) % Math.min(list.length, 6)];
  }
  return out;
}

/** Kinds of sizes: the letter of a shirt, the number of trousers and that of a shoe are remembered apart. */
export type SizeKind = 'kiyim' | 'shim' | 'poyabzal';
export const sizeKind = (g: GroupKey): SizeKind | null => (g === 'poyabzal' ? 'poyabzal' : g === 'jinsi' || g === 'shim' ? 'shim' : g === 'sumka' || g === 'aksessuar' ? null : 'kiyim');
/** The remembered size as this item writes it: "XXL / 2XL" of the table is "XXL" on one label and "2XL" on another. */
export const ownSize = (sizes: string[], mine: string | undefined) => (mine ? sizes.find((s) => mine.split('/').some((m) => m.trim() === s.trim())) ?? null : null);
