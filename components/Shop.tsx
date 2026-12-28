'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { dict, type Dict } from '@/lib/dict';
import { isForSale, type ForSale } from '@/lib/products';
import type { SizeKind } from '@/lib/match';
import { applySite } from '@/lib/site';
import type { CartLine, Drop, Lang, OrderRecord, Product, SiteSettings } from '@/lib/types';

/** A small localStorage-backed store: same value in every tab, empty during server render. */
function persisted<T>(key: string, empty: T, valid: (v: unknown) => v is T) {
  let value = empty;
  let loaded = false;
  const listeners = new Set<() => void>();
  const read = () => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
      return valid(parsed) ? parsed : empty;
    } catch {
      return empty;
    }
  };
  return {
    subscribe(fn: () => void) {
      listeners.add(fn);
      const onStorage = (e: StorageEvent) => { if (e.key === key) { value = read(); fn(); } };
      window.addEventListener('storage', onStorage);
      return () => { listeners.delete(fn); window.removeEventListener('storage', onStorage); };
    },
    get() { if (!loaded) { value = read(); loaded = true; } return value; },
    server: () => empty,
    set(next: T) {
      value = next;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
      listeners.forEach((fn) => fn());
    },
  };
}

const EMPTY_CART: CartLine[] = [];
const EMPTY_WISH: string[] = [];
const cartStore = persisted<CartLine[]>('zn-cart', EMPTY_CART, (v): v is CartLine[] =>
  Array.isArray(v) && v.every((l) => l && typeof l.id === 'string' && Number.isInteger(l.qty) && l.qty > 0));
const wishStore = persisted<string[]>('zn-wish', EMPTY_WISH, (v): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string'));

const EMPTY_SIZES: Partial<Record<SizeKind, string>> = {};
const EMPTY_ORDERS: OrderRecord[] = [];
const sizeStore = persisted('zn-size', EMPTY_SIZES, (v): v is typeof EMPTY_SIZES => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((x) => typeof x === 'string'));
const orderStore = persisted('zn-orders', EMPTY_ORDERS, (v): v is OrderRecord[] => Array.isArray(v) && v.every((o) => o && typeof o.key === 'string' && Number.isFinite(o.at) && Number.isFinite(o.total) && Array.isArray(o.items)));

export const MAX_QTY = 10;
export type Panel = 'cart' | 'search' | 'menu' | null;
export type Row = { line: CartLine; product: ForSale | null; /** Can be ordered as it stands: still sold, in stock, size still offered. */ ok: boolean };
const same = (a: CartLine, b: CartLine) => a.id === b.id && a.size === b.size && a.colour === b.colour;

/** What the share picture shows: one item, or the things of an outfit from top to bottom. */
export type Share = { items: Product[]; path: string; title: string };

type Ctx = {
  lang: Lang; t: Dict; products: Product[]; drop: Drop | null;
  /** The size chosen last, per kind of size: the next item has it chosen already. */
  mine: Partial<Record<SizeKind, string>>; remember: (kind: SizeKind | null, size: string) => void;
  orders: OrderRecord[]; keepOrder: (o: OrderRecord) => void; dropOrder: (key: string) => void;
  share: Share | null; openShare: (s: Share | null) => void;
  rows: Row[]; count: number; subtotal: number;
  add: (line: CartLine) => void; setQty: (line: CartLine, qty: number) => void; clear: () => void;
  wish: string[]; toggleWish: (id: string) => void;
  panel: Panel; open: (p: Panel) => void;
  quick: { product: ForSale; size: string | null } | null; openQuick: (q: Ctx['quick']) => void;
  say: (text: string) => void; message: string;
};

const ShopContext = createContext<Ctx | null>(null);
export const useShop = () => {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used inside <Shop>');
  return ctx;
};

export function Shop({ lang, products, drop, site, children }: { lang: Lang; products: Product[]; drop: Drop | null; site: SiteSettings; children: React.ReactNode }) {
  // Before anything below is drawn: contacts, section names and switches are the ones from the panel.
  applySite(site);
  const lines = useSyncExternalStore(cartStore.subscribe, cartStore.get, cartStore.server);
  const wish = useSyncExternalStore(wishStore.subscribe, wishStore.get, wishStore.server);
  const mine = useSyncExternalStore(sizeStore.subscribe, sizeStore.get, sizeStore.server);
  const orders = useSyncExternalStore(orderStore.subscribe, orderStore.get, orderStore.server);
  const [share, openShare] = useState<Share | null>(null);
  const [panel, open] = useState<Panel>(null);
  const [quick, openQuick] = useState<Ctx['quick']>(null);
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const say = useCallback((text: string) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(''), 2600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const value = useMemo<Ctx>(() => {
    const rows = lines.map((line): Row => {
      const product = products.filter(isForSale).find((p) => p.id === line.id) ?? null;
      return { line, product, ok: !!product && product.stock > 0 && (!product.sizes.length || product.sizes.includes(line.size ?? '')) };
    });
    const live = rows.filter((r) => r.ok);
    const subtotal = live.reduce((s, r) => s + r.product!.price * r.line.qty, 0);
    return {
      lang, t: dict(lang), products, drop, rows, subtotal,
      mine, remember(kind, size) { if (kind && sizeStore.get()[kind] !== size) sizeStore.set({ ...sizeStore.get(), [kind]: size }); },
      orders, keepOrder(o) { orderStore.set([o, ...orderStore.get().filter((x) => x.key !== o.key)].slice(0, 30)); }, dropOrder(key) { orderStore.set(orderStore.get().filter((o) => o.key !== key)); },
      share, openShare,
      count: live.reduce((s, r) => s + r.line.qty, 0),
      add(line) {
        const now = cartStore.get();
        const found = now.find((l) => same(l, line));
        cartStore.set(found ? now.map((l) => (l === found ? { ...l, qty: Math.min(MAX_QTY, l.qty + line.qty) } : l)) : [...now, line]);
      },
      setQty(line, qty) {
        cartStore.set(cartStore.get().flatMap((l) => (same(l, line) ? (qty < 1 ? [] : [{ ...l, qty: Math.min(MAX_QTY, qty) }]) : [l])));
      },
      clear: () => cartStore.set(EMPTY_CART),
      wish,
      toggleWish(id) { const now = wishStore.get(); wishStore.set(now.includes(id) ? now.filter((x) => x !== id) : [id, ...now]); },
      panel, open, quick, openQuick, say, message,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new `site` changes the texts
  }, [lang, products, drop, site, lines, wish, mine, orders, share, panel, quick, say, message]);

  return <ShopContext value={value}>{children}</ShopContext>;
}

/** Sends a copy of the product photo along an arc into the cart icon. */
export function flyToCart(from: Element | null | undefined) {
  const cart = document.querySelector('[data-cart-icon]');
  if (!cart) return;
  const bump = () => cart.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.28)' }, { transform: 'scale(1)' }],
    { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' },
  );
  if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = from.getBoundingClientRect();
  const b = cart.getBoundingClientRect();
  const ghost = from.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('id');
  ghost.setAttribute('aria-hidden', 'true');
  Object.assign(ghost.style, {
    position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: '0', inset: 'auto',
    zIndex: '200', pointerEvents: 'none', objectFit: 'contain', transition: 'none',
  });
  ghost.style.left = `${a.left}px`;
  ghost.style.top = `${a.top}px`;
  document.body.append(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const end = Math.max(0.05, 26 / a.height);
  ghost.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(${(1 + end) / 2.6}) rotate(-7deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(${end}) rotate(5deg)`, opacity: 0.5 },
    ],
    { duration: 640, easing: 'cubic-bezier(.5,.05,.3,1)' },
  ).finished.then(bump, () => {}).finally(() => ghost.remove());
}
