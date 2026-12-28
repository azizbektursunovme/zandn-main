import { COLOURS } from './colours';
import type { Colour, GroupKey, OwnItem, Product, StoreFile } from './types';

export const colour = (key: string): Colour => ({ name: { uz: key, ru: COLOURS[key]?.ru ?? key }, hex: COLOURS[key]?.hex ?? '#a89c8f' });

export const fromOwn = (a: OwnItem): Product => ({
  id: a.id, sku: a.id.startsWith('own-') ? `ZN-${a.id.slice(-5).toUpperCase()}` : a.id.toUpperCase(), slug: a.slug, name: { uz: a.name.uz, ru: a.name.ru || a.name.uz }, price: a.price, oldPrice: a.oldPrice, images: a.images, otherColours: a.otherColours ?? [],
  sizes: a.sizes, colours: a.colours.map(colour), stock: a.stock, group: a.group, source: 'own', fit: a.fit ?? 1, spin: a.spin, text: a.text, country: a.country,
});

/** A store item as one that is kept by hand from now on. */
export const toOwn = (p: Product): OwnItem => ({
  id: p.id, slug: p.slug, name: p.name, price: p.price ?? 0, oldPrice: p.oldPrice, group: p.group, sizes: p.sizes, colours: p.colours.map((c) => c.name.uz).filter((c) => Object.hasOwn(COLOURS, c)), stock: p.stock,
  images: p.images, fit: p.fit, text: p.text, country: p.country, spin: p.spin, otherColours: p.otherColours.length ? p.otherColours : undefined,
});

/** Own items stand before those of the store, samples come last. */
export const RANK = { own: 0, store: 1, sample: 2 };

export type Shown = { p: Product; /** Off the shelves for now. */ hidden: boolean; /** An own item that stands in for one of the store. */ copy: boolean };

/** Everything the panel shows, in shelf order, with what is hidden from the shop. */
export function shown(s: StoreFile, base: { store: Product[]; samples: Product[] }): Shown[] {
  const own = new Set(s.items.map((a) => a.id));
  const stored = new Set(base.store.map((p) => p.id));
  const gone = new Set(s.hidden);
  const list: Shown[] = [
    ...s.items.map((a) => ({ p: fromOwn(a), hidden: !!a.hidden || gone.has(a.id), copy: stored.has(a.id) })),
    ...(s.settings.store ? base.store : []).filter((p) => !own.has(p.id)).map((p) => ({ p, hidden: gone.has(p.id), copy: false })),
    ...(s.settings.samples ? base.samples : []).map((p) => ({ p, hidden: gone.has(p.id), copy: false })),
  ];
  const place = ({ p }: Shown) => { const i = s.order[p.group]?.indexOf(p.id) ?? -1; return i < 0 ? 1e6 : i; };
  return list.sort((a, b) => place(a) - place(b) || RANK[a.p.source] - RANK[b.p.source]);
}
export const inGroup = (list: Shown[], g: GroupKey) => list.filter(({ p }) => p.group === g);

const LETTERS: Record<string, string> = { 'o‘': 'o', 'g‘': 'g', а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ы: 'i', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h' };
/** The address of an item, made of its name and a short number that keeps it apart from the others. */
export const slugOf = (name: string, id: string) => `${name.toLowerCase().replace(/o‘|g‘|[а-яёўқғҳ]/g, (c) => LETTERS[c] ?? '').replace(/['’‘]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'mahsulot'}-${id.slice(-4)}`;
/** Apostrophes as the shop prints them. */
export const uzText = (s: string) => s.replace(/['’‘ʻ`]/g, '’').replace(/([og])’/gi, '$1‘');
