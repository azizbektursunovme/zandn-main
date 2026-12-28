import 'server-only';
import { cache } from 'react';
import policy from '@/content/catalog-policy.json';
import retired from '@/content/retired.json';
import samples from '@/content/samples.json';
import { STORE_ORIGIN } from './config';
import { colour, fromOwn, RANK } from './own';
import { brandIn, fetchStoreCatalog, uploadName } from './policy.mjs';
import { SECTIONS } from './sections';
import { on } from './site';
import { readStore } from './store';
import type { Colour, Drop, GroupKey, L10n, Product, ProductImage, Review } from './types';

type StoreProduct = {
  id: string; name: string; nameRu?: string; nameEn?: string; slug: string; price: number;
  images: string[]; sizes: string[]; colors: string[]; stock: number;
  category: { name: string; nameRu?: string; slug: string };
};
type ApprovedImage = { upload: string; cut: string; w: number; h: number; studio?: { src: string; w: number; h: number }; otherColour?: boolean };
type Sample = { id: string; group: string; name: L10n; colour: Colour; image: ProductImage; fit?: number; spin?: Product['spin'] };

const REVALIDATE = 300;
const approved = policy.approved as Record<string, { group?: string; country?: L10n; fit?: number; spin?: Product['spin']; images: ApprovedImage[] }>;
const rejected = policy.rejected as Record<string, string>;

/** The store mixes ' and ‘ in Uzbek words; the site prints o‘, g‘ and ’ elsewhere. */
const uz = (s: string) => s.replace(/['’‘ʻ`]/g, '’').replace(/([og])’/gi, '$1‘');

function groupOf(p: StoreProduct): GroupKey | null {
  const chosen = approved[p.id].group;
  if (chosen) return chosen as GroupKey;
  if (p.category.slug === 'poyabzal') return 'poyabzal';
  if (p.category.slug === 'sumkalar') return 'sumka';
  if (p.category.slug === 'aksessuarlar') return 'aksessuar';
  const n = uz(p.name).toLowerCase();
  if (n.includes('jinsi')) return 'jinsi';
  if (n.includes('shim')) return 'shim';
  if (/\bpolo\b/.test(n)) return 'polo';
  if (n.includes('futbolka')) return 'futbolka';
  if (/kurtka|parka|bomber|puxovik/.test(n)) return 'kurtka';
  if (/xudi|svitshot|hudi/.test(n)) return 'svitshot';
  if (n.includes('ko‘ylak')) return 'koylak';
  console.warn(`${p.id}: section unknown, set "group" for it in content/catalog-policy.json`);
  return null;
}

/** `/api/obraz` has no old price, the search endpoint does. A miss only hides the discount badge. */
async function oldPriceOf(p: StoreProduct): Promise<number | null> {
  try {
    const res = await fetch(`${STORE_ORIGIN}/api/qidiruv/takliflar?q=${encodeURIComponent(p.name)}`, {
      next: { revalidate: REVALIDATE }, signal: AbortSignal.timeout(6_000),
    });
    if (!res.ok) return null;
    const { products = [] } = (await res.json()) as { products?: { id: string; oldPrice: number | null }[] };
    const old = products.find((x) => x.id === p.id)?.oldPrice ?? null;
    return old && old > p.price ? old : null;
  } catch {
    return null;
  }
}

function fromStore(p: StoreProduct, oldPrice: number | null): Product | null {
  const live = new Set(p.images.map(uploadName));
  // Photos that were checked by eye. An item does not leave the shelf because the store took new photos of it, but somebody has to look at them.
  const group = groupOf(p);
  const own = approved[p.id].images.filter((i) => !i.otherColour);
  if (!own.length || !group) return null;
  if (!own.some((i) => live.has(i.upload))) console.warn(`${p.id}: the store has other photos now, check them and update content/catalog-policy.json`);
  const studio = (list: ApprovedImage[]) => list.flatMap((i): ProductImage[] => (i.studio ? [{ ...i.studio, kind: 'studio' }] : []));
  const photos = (list: ApprovedImage[]) => list.map((i): ProductImage => ({ src: i.cut, w: i.w, h: i.h, kind: 'photo' }));
  const others = approved[p.id].images.filter((i) => i.otherColour && live.has(i.upload));
  return {
    id: p.id, sku: p.id.toUpperCase(), slug: p.slug, name: { uz: uz(p.name), ru: p.nameRu || uz(p.name) }, price: p.price, oldPrice,
    images: studio(own).length ? studio(own) : photos(own), otherColours: studio(others),
    sizes: p.sizes, colours: p.colors.map((c) => colour(uz(c))), stock: p.stock, group, source: 'store', fit: approved[p.id].fit ?? 1, spin: approved[p.id].spin, country: approved[p.id].country,
  };
}

const fromSample = (s: Sample): Product => ({
  id: s.id, sku: s.id.toUpperCase(), slug: `namuna-${s.id.slice(2)}`, name: s.name, price: null, oldPrice: null, images: [{ ...s.image, kind: 'studio' }], otherColours: [],
  sizes: [], colours: [s.colour], stock: 0, group: s.group as GroupKey, source: 'sample', fit: s.fit ?? 1, spin: s.spin,
});

/** Live zandn.uz products that carry no third-party brand. */
const storeProducts = cache(async (): Promise<Product[]> => {
  const all = (await fetchStoreCatalog(STORE_ORIGIN, { next: { revalidate: REVALIDATE } } as RequestInit)) as StoreProduct[];
  const clean = all.filter((p) => approved[p.id] && !rejected[p.id] && !brandIn([p.name, p.nameRu ?? '', p.nameEn ?? ''], policy.brands));
  const list = await Promise.all(clean.map(async (p) => fromStore(p, await oldPriceOf(p))));
  return list.filter((p): p is Product => p !== null);
});

const allSamples = () => (samples as Sample[]).map(fromSample);

/** What the panel shows besides its own items: everything the store and the samples have, hidden or not. */
export async function forPanel(): Promise<{ store: Product[]; samples: Product[]; reached: boolean }> {
  try { return { store: await storeProducts(), samples: allSamples(), reached: true }; } catch (error) { console.error('Panel:', error); return { store: [], samples: allSamples(), reached: false }; }
}
/** Addresses that belong to somebody already. */
export const takenBy = (list: { store: Product[]; samples: Product[] }) => [...[...list.store, ...list.samples].map(({ id, slug }) => ({ id, slug })), ...(retired as string[]).map((slug) => ({ id: '', slug }))];

/** Everything on the shelves in shelf order: section by section, own items first, samples last unless data/store.json says otherwise. */
const shelves = cache(async (): Promise<Product[]> => {
  const { items, hidden, order, settings, matches } = await readStore();
  const live = settings.store ? await storeProducts() : [];
  const list = [
    ...items.filter((a) => !a.hidden && a.images.length > 0).map(fromOwn),
    ...live.filter((p) => !items.some((a) => a.id === p.id)),
    ...(settings.samples ? allSamples() : []),
  ].filter((p) => !hidden.includes(p.id) && SECTIONS.includes(p.group)).map((p) => ({ ...p, ...(matches[p.id] && { goes: matches[p.id] }), ...(!on('spin') && { spin: undefined }) }));
  const place = (p: Product) => { const i = order[p.group]?.indexOf(p.id) ?? -1; return i < 0 ? 1e6 : i; };
  return list.sort((a, b) => SECTIONS.indexOf(a.group) - SECTIONS.indexOf(b.group) || place(a) - place(b) || RANK[a.source] - RANK[b.source]);
});
/** The collection with an opening time, also for some time after it has opened. */
export const getDrop = cache(async (): Promise<Drop | null> => {
  const [{ drop }, all] = await Promise.all([readStore(), shelves()]);
  const items = drop ? drop.items.flatMap((id) => all.find((p) => p.id === id) ?? []) : [];
  return drop && items.length ? { at: Date.parse(drop.at), title: drop.title, items } : null;
});

/** What can be seen and bought now: a collection that has not opened yet is left out, also for the order route. */
export const getProducts = cache(async (): Promise<Product[]> => {
  const [all, drop] = await Promise.all([shelves(), getDrop()]);
  return drop && Date.now() < drop.at ? all.filter((p) => !drop.items.some((d) => d.id === p.id)) : all;
});

/** Reviews of one item, or all of them. */
export const getReviews = async (product?: string): Promise<Review[]> => { const { reviews } = await readStore(); return on('reviews') ? reviews.filter((r) => !r.hidden && (!product || r.product === product)) : []; };

export const getProduct = async (slug: string) => (await getProducts()).find((p) => p.slug === slug) ?? null;
