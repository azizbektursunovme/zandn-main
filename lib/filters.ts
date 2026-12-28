import { searchProducts } from './search';
import type { Product } from './types';

export type Sort = 'yangi' | 'arzon' | 'qimmat';
export type Filters = { q: string; sizes: string[]; colours: string[]; min: number | null; max: number | null; sale: boolean; sort: Sort };
export type Params = Record<string, string | string[] | undefined>;

export const NO_FILTERS: Filters = { q: '', sizes: [], colours: [], min: null, max: null, sale: false, sort: 'yangi' };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';
const list = (v: string | string[] | undefined) => one(v).split(',').map((s) => s.trim()).filter(Boolean);
const num = (v: string | string[] | undefined) => { const n = parseInt(one(v), 10); return Number.isFinite(n) && n > 0 ? n : null; };

/** Section links of the previous site are redirected in proxy.ts; `q` keeps working as it was. */
export function readFilters(p: Params): Filters {
  const sort = one(p.saralash);
  return {
    q: one(p.q).slice(0, 80), sizes: list(p.olcham), colours: list(p.rang),
    min: num(p.dan), max: num(p.gacha), sale: one(p.chegirma) === '1', sort: sort === 'arzon' || sort === 'qimmat' ? sort : 'yangi',
  };
}

export function writeFilters(f: Filters) {
  const s = new URLSearchParams();
  if (f.q) s.set('q', f.q);
  if (f.sizes.length) s.set('olcham', f.sizes.join(','));
  if (f.colours.length) s.set('rang', f.colours.join(','));
  if (f.min) s.set('dan', String(f.min));
  if (f.max) s.set('gacha', String(f.max));
  if (f.sale) s.set('chegirma', '1');
  if (f.sort !== 'yangi') s.set('saralash', f.sort);
  const text = s.toString();
  return text ? `?${text}` : '';
}

export function applyFilters(products: Product[], f: Filters) {
  const found = searchProducts(products, f.q).filter((p) =>
    (!f.sizes.length || p.sizes.some((s) => f.sizes.includes(s))) &&
    (!f.colours.length || p.colours.some((c) => f.colours.includes(c.name.uz))) &&
    (!f.min || (p.price ?? 0) >= f.min) && (!f.max || (p.price !== null && p.price <= f.max)) && (!f.sale || p.oldPrice !== null));
  if (f.sort === 'arzon') return found.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || 0);
  if (f.sort === 'qimmat') return found.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
  return found;
}

const ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '4XL'];
export const sortSizes = (sizes: string[]) => [...new Set(sizes)].sort((a, b) => {
  const x = ORDER.indexOf(a), y = ORDER.indexOf(b);
  return x >= 0 && y >= 0 ? x - y : x >= 0 ? -1 : y >= 0 ? 1 : Number(a) - Number(b);
});
