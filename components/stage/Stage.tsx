'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Component, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { href } from '@/lib/config';
import { applyFilters, NO_FILTERS, readFilters, writeFilters, type Filters } from '@/lib/filters';
import { covers, itemPath, wallItems, wallPath, type WallKey } from '@/lib/products';
import { GROUPS, isSection, SECTIONS } from '@/lib/sections';
import { on } from '@/lib/site';
import type { Product } from '@/lib/types';
import { Footer, HomeLinks } from '../Footer';
import { Header } from '../Header';
import { Icon } from '../Icon';
import { Panels } from '../Panels';
import { Shelf } from '../Shelf';
import { useShop } from '../Shop';
import { DropLine } from '../show/Drop';
import { Touch } from '../Touch';
import { bare, usePath } from '../usePath';
import { Closeup } from './Closeup';
import { FilterButton } from './Filters';
import { appear, cellOf, dive, pan, snapshot, swap, zoom, type Snap } from './moves';
import { StageLink, VisitContext } from './StageLink';
import { Wall } from './Wall';

type Place = { wall: WallKey | null; slug: string | null };
/** `from` is set while the camera moves: what it leaves stays on the page until it has arrived. */
type Scene = Place & { from: Place | null };

/** An item opened from the full catalogue or the saved list goes back there, any other one to its section. */
function placeOf(path: string, products: Product[], wall: WallKey | null): Place {
  if (path === '/') return { wall: 'home', slug: null };
  if (path === '/katalog') return { wall: 'all', slug: null };
  if (path === '/sevimli') return { wall: 'wish', slug: null };
  const [, root, name, more] = path.split('/');
  if (root === 'katalog' && isSection(name) && !more) return { wall: name, slug: null };
  const item = root === 'mahsulot' && !more ? products.find((p) => p.slug === name) : null;
  if (item) return { wall: wall === 'all' || wall === 'wish' ? wall : item.group, slug: item.slug };
  return { wall: null, slug: null };
}

/** React has no hook for "right before the page changes", which every move needs to start from. */
class Shutter extends Component<{ scene: Scene; before: () => Snap; after: (prev: Scene, snap: Snap) => void; children: React.ReactNode }, object, Snap | null> {
  getSnapshotBeforeUpdate(prev: Shutter['props']) { return prev.scene === this.props.scene ? null : this.props.before(); }
  componentDidUpdate(prev: Shutter['props'], _: object, snap: Snap | null) { if (snap) this.props.after(prev.scene, snap); }
  render() { return this.props.children; }
}

/** Row of sections above the shelves, scrolled so that the open one is in sight. */
function Tabs({ label, children }: { label: string; children: React.ReactNode }) {
  const row = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const now = row.current?.querySelector<HTMLElement>('[aria-current]');
    if (now) row.current!.scrollLeft = now.offsetLeft + now.offsetWidth / 2 - row.current!.clientWidth / 2;
  }, []);
  return <nav className="tabs" aria-label={label} ref={row}>{children}</nav>;
}

/** Marks a history entry whose page has not arrived yet; the router writes its own entry over it. */
const HALF = 'znHalf';

const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' });
const filtersInAddress = () => readFilters(Object.fromEntries(new URLSearchParams(window.location.search)));

/** The shop as one wall of shelves: pages of walls and items are places the camera goes to. */
export function Stage({ children }: { children: React.ReactNode }) {
  const { lang, t, products, wish } = useShop();
  const router = useRouter();
  const path = usePath();
  const root = useRef<HTMLDivElement>(null);

  // A click moves the camera at once; the router's path catches up a moment later.
  const [ahead, setAhead] = useState<{ to: string; at: string } | null>(null);
  if (ahead && ahead.at !== path) setAhead(null);
  const target = ahead?.at === path ? ahead.to : path;
  const popped = useRef(false);

  const [scene, setScene] = useState<Scene>(() => ({ ...placeOf(path, products, null), from: null }));
  const place = placeOf(target, products, scene.wall);
  if (place.wall !== scene.wall || place.slug !== scene.slug) {
    setScene({ ...place, from: place.wall ? { wall: scene.wall, slug: scene.slug } : null });
  }

  /* Filters belong to one wall. They are written into the address, so a filtered wall can be shared. */

  const [filter, setFilter] = useState<{ wall: WallKey | null; f: Filters }>({ wall: null, f: NO_FILTERS });
  const settled = !!scene.wall && !scene.slug && !scene.from && target === path;
  const unwritten = useRef<Filters | null>(null);
  useEffect(() => {
    if (!settled) return;
    if (filter.wall !== scene.wall) setFilter({ wall: scene.wall, f: filtersInAddress() });
    else if (unwritten.current === filter.f) {
      unwritten.current = null;
      window.history.replaceState(null, '', window.location.pathname + writeFilters(filter.f));
    }
  }, [settled, scene.wall, filter]);
  const setFilters = (wall: WallKey, f: Filters) => { unwritten.current = f; setFilter({ wall, f }); };
  const lists = useMemo(() => {
    const cache = new Map<WallKey, Product[]>();
    return (key: WallKey) => {
      let list = cache.get(key);
      if (!list) {
        list = wallItems(products, key, wish);
        if (key === filter.wall && key !== 'home' && key !== 'wish') list = applyFilters(list, filter.f);
        cache.set(key, list);
      }
      return list;
    };
  }, [products, wish, filter]);

  /* The way: the address changes with the click, not when the router has the page. "Back" is then one step back on any network. */

  /** The filter that belongs to the wall at `to`, as it stands in the address. */
  const query = (to: string) => {
    const p = placeOf(to, products, scene.wall);
    return p.wall && !p.slug && p.wall === filter.wall ? writeFilters(filter.f) : '';
  };
  const visit = (to: string, replace = false) => {
    popped.current = false;
    if (to === target) {
      // Already here: the whole wall from its top.
      if (scene.wall && !scene.slug && filter.wall === scene.wall && writeFilters(filter.f)) setFilters(scene.wall, NO_FILTERS);
      window.scrollTo({ top: 0 });
      return;
    }
    setAhead(to === path ? null : { to, at: path });
    const url = href(lang, to) + query(to);
    window.history[replace ? 'replaceState' : 'pushState']({ [HALF]: true }, '', url);
    router.replace(url, { scroll: false });
  };

  const onPop = useEffectEvent((e: PopStateEvent) => {
    popped.current = true;
    const to = bare(window.location.pathname);
    const place = placeOf(to, products, scene.wall);
    // The camera turns round at once; a text page waits for its text.
    setAhead(place.wall && to !== path ? { to, at: path } : null);
    if (place.wall && !place.slug) setFilter({ wall: place.wall, f: filtersInAddress() });
    // Left before its page had arrived: ask for it again, after the router's own listener.
    if (e.state?.[HALF]) setTimeout(() => router.replace(window.location.pathname + window.location.search, { scroll: false }));
  });

  /* The camera */

  const running = useRef<Animation[]>([]);
  const move = useRef(0);
  /** Where the reader was: per wall, and per path for text pages and items. */
  const spots = useRef(new Map<string, number>());
  /** Stepping back from a text page to an item: the reader gets the place on its page back, too. */
  const returns = useRef(false);

  function after(prev: Scene, snap: Snap) {
    const stage = root.current!;
    const find = (s: string) => stage.querySelector<HTMLElement>(s);
    running.current.forEach((a) => a.cancel());
    stage.querySelectorAll<HTMLElement>('.cell').forEach((c) => { c.style.visibility = ''; });
    if (prev.wall === scene.wall && prev.slug === scene.slug) { arrive(prev); return; }

    const back = popped.current;
    popped.current = false;
    returns.current = back && !!scene.slug && !prev.wall;
    if (prev.wall && !prev.slug && !prev.from) spots.current.set(prev.wall, snap.y);
    // Text pages: the router goes to the top after a click; stepping back returns to where the reader was.
    if (!scene.wall) { if (back) jump(spots.current.get(path) ?? 0); return; }

    const wall = find(`[data-wall="${scene.wall}"]`);
    const old = prev.wall !== scene.wall ? find(`[data-wall="${prev.wall}"]`) : null;
    const closeup = find('.closeup');
    const sameWall = prev.wall === scene.wall;
    const product = products.find((p) => p.slug === (scene.slug ?? prev.slug));
    const cell = product && wall && cellOf(wall, product.id);

    // From here on everything that moves is fixed to the window, so the page itself can go back to its top.
    const shift = (el: HTMLElement | null, y: number) => el?.style.setProperty('--y', `${-y}px`);
    if (!scene.slug) shift(closeup, snap.y);
    if (!prev.from) shift(old, snap.y);
    if (wall && !(scene.slug && prev.slug)) {
      let y = scene.slug || (prev.slug && sameWall) || back ? spots.current.get(scene.wall) ?? 0 : 0;
      if (!scene.slug && prev.slug && cell && (cell.offsetTop < y + 40 || cell.offsetTop + cell.offsetHeight > y + innerHeight)) {
        y = Math.max(0, Math.min(cell.offsetTop - (innerHeight - cell.offsetHeight) / 2, wall.offsetHeight - innerHeight));
      }
      shift(wall, y);
      spots.current.set(scene.wall, y);
    }
    jump(0);

    let run: Animation[] = [];
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (scene.slug) run = prev.slug ? pan(closeup!, snap) : cell && sameWall ? zoom(wall, closeup!, product.id, snap, true) : appear(closeup!);
      else if (prev.slug) run = cell && sameWall ? zoom(wall, closeup!, product.id, snap, false) : swap(closeup, wall!);
      else {
        const section = prev.wall === 'home' ? scene.wall : scene.wall === 'home' ? prev.wall : null;
        const cover = covers(products).find((p) => p.group === section);
        run = (old && cover && dive(old, wall!, cover.id)) || swap(old, wall!);
      }
    }
    running.current = run;
    const mine = ++move.current;
    void Promise.allSettled(run.map((a) => a.finished)).then(() => {
      if (move.current === mine) setScene((s) => ({ ...s, from: null }));
    });
  }

  /** The camera has stopped: the page scrolls normally again. */
  function arrive(prev: Scene) {
    const stage = root.current!;
    if (!scene.slug) jump(spots.current.get(scene.wall!) ?? 0);
    const active = document.activeElement;
    if (!active || active === document.body || active.closest('[inert]')) {
      const left = !scene.slug && products.find((p) => p.slug === prev.from?.slug);
      const cell = left && stage.querySelector<HTMLElement>(`[data-id="${CSS.escape(left.id)}"] a`);
      (cell || stage.querySelector<HTMLElement>(scene.slug ? '.hud h1' : '.wall h1'))?.focus({ preventScroll: true });
    }
    setTimeout(() => stage.querySelectorAll<HTMLElement>('.cell[data-lit]').forEach((c) => { delete c.dataset.lit; }), 350);
  }

  useEffect(() => {
    const key = 'zn-scroll';
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    window.history.scrollRestoration = 'manual';
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null') as { path: string; y: number } | null;
      if (saved && entry && entry.type !== 'navigate' && saved.path === window.location.pathname) jump(saved.y);
    } catch { /* no storage: start at the top */ }
    const pop = (e: PopStateEvent) => onPop(e);
    const hide = () => { try { sessionStorage.setItem(key, JSON.stringify({ path: window.location.pathname, y: window.scrollY })); } catch { /* same */ } };
    window.addEventListener('popstate', pop);
    window.addEventListener('pagehide', hide);
    return () => { window.removeEventListener('popstate', pop); window.removeEventListener('pagehide', hide); };
  }, []);

  // In the layout phase: the listener has to be gone before the router scrolls to the top of the next page.
  const listens = !scene.wall || (!!scene.slug && !scene.from && target === path);
  useLayoutEffect(() => {
    if (returns.current && target === path) { returns.current = false; jump(spots.current.get(path) ?? 0); }
    if (!listens) return;
    if (!scene.wall && popped.current) { popped.current = false; jump(spots.current.get(path) ?? 0); }
    const keep = () => { spots.current.set(path, window.scrollY); };
    window.addEventListener('scroll', keep, { passive: true });
    return () => window.removeEventListener('scroll', keep);
  }, [path, target, listens, scene.wall]);

  // An ordinary link to a text page: the reader starts at its top, not at the link that was left behind.
  const seen = useRef(path);
  useEffect(() => {
    if (seen.current === path) return;
    seen.current = path;
    if (!scene.wall && !window.location.hash) document.getElementById('asosiy')?.focus({ preventScroll: true });
  }, [path, scene.wall]);

  /* Keys: Esc steps back to the wall, arrows go along the shelf. Steps along a shelf share one history entry. */

  const slug = scene.slug ?? scene.from?.slug;
  const product = slug ? products.find((p) => p.slug === slug) : undefined;
  const shelf = product && scene.wall ? lists(scene.wall) : [];
  const around = !product || shelf.includes(product) ? shelf : wallItems(products, product.group, wish);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!scene.slug || !product || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') { visit(wallPath(scene.wall!)); return; }
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step || around.length < 2 || (e.target instanceof Element && e.target.closest('.below, input, select, textarea'))) return;
    e.preventDefault();
    visit(itemPath(around[(around.indexOf(product) + step + around.length) % around.length]), true);
  });
  useEffect(() => {
    const press = (e: KeyboardEvent) => onKey(e);
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, []);

  // The wall behind an item opened by its own address is hung up once the page has loaded.
  const [ready, setReady] = useState(false);
  useEffect(() => { const id = setTimeout(() => setReady(true), 1200); return () => clearTimeout(id); }, []);
  // The light runs along the shelves once, when the shop is entered; later the camera does the work.
  useEffect(() => { const id = setTimeout(() => { document.documentElement.dataset.been = ''; }, 2600); return () => clearTimeout(id); }, []);

  const { from } = scene;
  const behind = !scene.slug || (from ? from.wall === scene.wall : ready);
  const walls = [...new Set([from && !from.slug ? from.wall : null, behind ? scene.wall : null])].filter((w) => w !== null);
  const sections = SECTIONS.filter((g) => products.some((p) => p.group === g));

  // Sections stand side by side in the order of the tabs. Like steps along a shelf, these share one history entry.
  const ring: WallKey[] = ['all', ...sections];
  const beside = (key: WallKey) => (ring.includes(key) && ring.length > 1 ? (d: 1 | -1) => visit(wallPath(ring[(ring.indexOf(key) + d + ring.length) % ring.length]), true) : undefined);

  const head = (key: WallKey) => {
    if (key === 'home') return <><p className="tiny">{t.stage.pick}</p><h1 tabIndex={-1}>{t.stage.tagline}</h1><div className="wall__tools"><DropLine />{on('obraz') && <Link className="filter-btn" href={href(lang, '/obraz')}><Icon name="shuffle" size={17} />{t.outfit.build}</Link>}</div></>;
    if (key === 'wish') return <h1 tabIndex={-1}>{t.wish.title}</h1>;
    return (
      <>
        <p className="tiny">{t.nav.catalog}</p>
        <h1 tabIndex={-1}>{key === 'all' ? t.stage.everything : GROUPS[key][lang]}</h1>
        <Tabs label={t.catalog.category}>
          <StageLink to="/katalog" aria-current={key === 'all' ? 'page' : undefined}>{t.ui.all}</StageLink>
          {sections.map((g) => <StageLink key={g} to={wallPath(g)} aria-current={key === g ? 'page' : undefined}>{GROUPS[g][lang]}</StageLink>)}
        </Tabs>
        {on('filter') && <FilterButton items={wallItems(products, key, wish)} found={lists(key).length} filters={filter.wall === key ? filter.f : NO_FILTERS} onChange={(f) => setFilters(key, f)} />}
      </>
    );
  };

  const empty = (key: WallKey) => {
    const filtered = key === filter.wall && writeFilters(filter.f) !== '';
    const [title, text] = key === 'wish' ? [t.wish.empty, t.wish.text] : filtered ? [t.catalog.none, t.catalog.noneText] : [t.stage.none, t.stage.noneText];
    return (
      <div className="blank">
        <span className="blank__shelf" aria-hidden="true">{key === 'wish' && <Icon name="heart" size={84} />}<Shelf /></span>
        <p className="blank__title">{title}</p>
        <p>{text}</p>
        {filtered ? <button type="button" className="btn" onClick={() => setFilters(key, NO_FILTERS)}>{t.catalog.reset}</button> : <StageLink className="btn" to="/katalog">{t.cart.go}</StageLink>}
      </div>
    );
  };

  return (
    <VisitContext value={visit}>
      <Header back={scene.slug ? scene.wall : null} at={target} query={query(target)} />
      <main id="asosiy" tabIndex={-1}>
        <div className="stage" ref={root} data-view={scene.slug ? 'item' : scene.wall ? 'wall' : 'page'} data-moving={from ? (scene.slug && from.slug ? 'along' : 'depth') : undefined}>
          <div className="stage__back" aria-hidden="true">
            <picture>
              <source media="(max-width: 999px)" srcSet="/stage/wall-s.webp" />
              <img src="/stage/wall.webp" width={2560} height={1440} alt="" fetchPriority="high" />
            </picture>
            <i className="stage__sky" />
          </div>
          <Shutter scene={scene} before={() => snapshot(root.current!)} after={after}>
            {walls.map((key) => (
              <Wall key={key} wall={key} items={lists(key)} head={head(key)} hidden={!!scene.slug || key !== scene.wall} onStep={beside(key)}>
                {key === 'home' ? <HomeLinks /> : lists(key).length === 0 && empty(key)}
              </Wall>
            ))}
            {product && <Closeup product={product} list={around} leaving={!scene.slug} onStep={visit} />}
          </Shutter>
        </div>
        <div className="below" data-stale={target !== path || undefined}>{children}</div>
      </main>
      <Footer />
      <Panels />
      <Touch />
    </VisitContext>
  );
}
