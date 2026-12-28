import { SECTIONS } from './sections';
import type { GroupKey, Product } from './types';

/** A shelf wall of the shop: the first one with one item per section, a section, everything, or the saved items. */
export type WallKey = 'home' | 'all' | 'wish' | GroupKey;

export type ForSale = Product & { price: number };
/** Samples only show how a shelf looks: they have no price and never reach the cart. */
export const isForSale = (p: Product | null | undefined): p is ForSale => !!p && p.price !== null && p.source !== 'sample';

/** The item on a section's first shelf also stands for the section on the first wall. */
export const covers = (products: Product[]) => SECTIONS.flatMap((g) => products.find((p) => p.group === g) ?? []);

export const wallItems = (products: Product[], key: WallKey, wish: string[]): Product[] =>
  key === 'home' ? covers(products)
    : key === 'all' ? products
      : key === 'wish' ? wish.flatMap((id) => products.find((p) => p.id === id) ?? [])
        : products.filter((p) => p.group === key);

export const wallPath = (key: WallKey) => (key === 'home' ? '/' : key === 'all' ? '/katalog' : key === 'wish' ? '/sevimli' : `/katalog/${key}`);
export const itemPath = (p: Product) => `/mahsulot/${p.slug}`;

/** Views that can stand on the shelf: prepared pictures of the item and of its other colours. */
export const shelfViews = (p: Product) => {
  const own = p.images.filter((i) => i.kind === 'studio');
  return [...(own.length ? own : p.images.slice(0, 1)), ...p.otherColours.filter((i) => i.kind === 'studio')];
};

/** Which of these views can be turned around, or -1. */
export const turningView = (p: Product) => (!p.spin ? -1 : p.spin.still ? shelfViews(p).findIndex((v) => v.src === p.spin!.still) : 0);

export const discount = (p: Product) => (p.oldPrice && p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);