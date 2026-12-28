'use client';

import Image from 'next/image';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { telegram } from '@/lib/ask';
import { DELIVERY, money } from '@/lib/config';
import { outfit, ownSize, partItems, PARTS, sizeKind, type Part } from '@/lib/match';
import { isForSale, itemPath, shelfViews } from '@/lib/products';
import { on } from '@/lib/site';
import type { Product } from '@/lib/types';
import { Icon } from '../Icon';
import { Shelf } from '../Shelf';
import { flyToCart, useShop } from '../Shop';
import { StageLink } from '../stage/StageLink';
import { thrown, useDrag } from '../stage/useDrag';

type Worn = Partial<Record<Part, string>>;

/** One shelf of the outfit: the things slide along it, the one in the middle is worn. */
function Rail({ part, items, value, onChange }: { part: Part; items: Product[]; value: string; onChange: (id: string) => void }) {
  const { lang, t } = useShop();
  const rail = useRef<HTMLDivElement>(null);
  const i = Math.max(0, items.findIndex((p) => p.id === value));
  /** Set while the shelf slides by itself: what passes the middle then is not a choice. */
  const auto = useRef(false);
  /** The item the finger has chosen: the shelf is there already. */
  const own = useRef('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const first = useRef(true);

  const go = (index: number, behavior: ScrollBehavior) => {
    const el = rail.current!;
    const slide = el.children[index] as HTMLElement | undefined;
    if (!slide) return;
    const left = slide.offsetLeft - (el.clientWidth - slide.offsetWidth) / 2;
    if (Math.abs(el.scrollLeft - left) < 3) return;
    auto.current = true;
    el.scrollTo({ left, behavior });
  };
  useLayoutEffect(() => {
    if (own.current === items[i]?.id) { own.current = ''; return; }
    go(i, first.current || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
    first.current = false;
  }, [i, items]);
  useEffect(() => {
    const again = () => go(i, 'instant');
    window.addEventListener('resize', again);
    return () => window.removeEventListener('resize', again);
  }, [i]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const look = () => {
    const el = rail.current!;
    const middle = el.scrollLeft + el.clientWidth / 2;
    const at = [...el.children].findIndex((c) => { const s = c as HTMLElement; return s.offsetLeft <= middle && s.offsetLeft + s.offsetWidth > middle; });
    if (at >= 0 && items[at].id !== value) { own.current = items[at].id; onChange(items[at].id); }
  };
  const settle = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (rail.current?.hasAttribute('data-dragging')) return;
      auto.current = false;
      look();
      rail.current?.removeAttribute('data-free');
    }, 150);
  };
  // A finger scrolls the shelf by itself; the mouse needs a hand. One pull is one item, a long one goes further.
  const from = useRef({ left: 0, i: 0 });
  useDrag(rail, {
    mouseOnly: true,
    start() { auto.current = false; from.current = { left: rail.current!.scrollLeft, i }; rail.current!.dataset.free = ''; },
    move(dx) { rail.current!.scrollLeft = from.current.left - dx; },
    end(dx, speed) {
      const to = Math.max(0, Math.min(items.length - 1, i === from.current.i ? i + thrown(dx, speed) : i));
      if (to !== i) { own.current = items[to].id; onChange(items[to].id); }
      go(to, matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
      settle();
    },
  });
  const step = (d: number) => onChange(items[(i + d + items.length) % items.length].id);
  const name = t.outfit.parts[part];
  return (
    <section className="wear" data-part={part}>
      <Shelf />
      <div className="wear__rail" ref={rail} tabIndex={0} role="group" aria-label={`${name}: ${items[i]?.name[lang]}`}
        onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); step(d); } }}
        onScroll={() => { if (!auto.current) look(); settle(); }}>
        {items.map((p, n) => {
          const view = shelfViews(p)[0];
          return (
            <div key={p.id} className="wear__item" data-on={n === i || undefined} style={{ '--ar': view.w / view.h, '--fit': p.fit } as React.CSSProperties} onClick={() => onChange(p.id)}>
              <span className="piece"><Image src={view.src} width={view.w} height={view.h} sizes="(min-width: 1000px) 24vw, 56vw" alt="" draggable={false} loading={Math.abs(n - i) < 2 ? 'eager' : 'lazy'} /></span>
            </div>
          );
        })}
      </div>
      <button type="button" className="icon-btn wear__prev" onClick={() => step(-1)} aria-label={`${name}: ${t.ui.prev}`}><Icon name="left" size={20} /></button>
      <button type="button" className="icon-btn wear__next" onClick={() => step(1)} aria-label={`${name}: ${t.ui.next}`}><Icon name="right" size={20} /></button>
    </section>
  );
}

/** Three shelves, one over the other: a shirt, trousers and shoes that are bought together. */
export function Outfit() {
  const { lang, t, products, mine, remember, add, say, openShare, open } = useShop();
  const o = t.outfit;
  const rows = useMemo(() => Object.fromEntries(PARTS.map((part) => [part, partItems(products, part)])) as Record<Part, Product[]>, [products]);
  const pick = (turn: number, fixed: Partial<Record<Part, Product>> = {}): Worn => Object.fromEntries(Object.entries(outfit(products, fixed, turn)).map(([part, p]) => [part, p!.id]));
  const [worn, setWorn] = useState<Worn>(() => pick(0));
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState(false);
  const [turn, setTurn] = useState(0);
  const lines = useRef<HTMLUListElement>(null);

  // The outfit stands in the address: a link shows the same three things.
  useLayoutEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const fixed: Partial<Record<Part, Product>> = {};
    for (const part of PARTS) { const p = rows[part].find((x) => x.id === q.get(part)); if (p) fixed[part] = p; }
    if (Object.keys(fixed).length) setWorn(pick(0, fixed));
    // Only what the page was opened with counts; later the choice writes the address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const query = (w: Worn) => `?${PARTS.flatMap((part) => (w[part] ? [`${part}=${w[part]}`] : [])).join('&')}`;
  const written = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wear = (next: Worn) => {
    setWorn(next);
    setMissing(false);
    clearTimeout(written.current);
    written.current = setTimeout(() => window.history.replaceState(null, '', window.location.pathname + query(next)), 300);
  };
  useEffect(() => () => clearTimeout(written.current), []);

  const items = PARTS.flatMap((part) => { const p = rows[part].find((x) => x.id === worn[part]); return p ? [{ part, p }] : []; });
  const sale = items.flatMap(({ p }) => (isForSale(p) && p.stock > 0 ? [p] : []));
  const sizeOf = (p: Product) => sizes[p.id] ?? ownSize(p.sizes, mine[sizeKind(p.group) ?? 'kiyim']);
  const total = sale.reduce((s, p) => s + p.price, 0);

  const put = () => {
    if (sale.some((p) => p.sizes.length && !sizeOf(p))) {
      setMissing(true);
      lines.current?.querySelector<HTMLElement>('[data-missing] .chip')?.focus();
      return;
    }
    for (const p of sale) {
      add({ id: p.id, size: sizeOf(p), colour: p.colours[0]?.name.uz ?? null, qty: 1 });
      flyToCart(document.querySelector(`.wear[data-part="${items.find((x) => x.p === p)!.part}"] .wear__item[data-on] img`));
    }
    say(t.ui.added);
    setTimeout(() => open('cart'), 900);
  };

  return (
    <section className="outfit show">
      <header className="outfit__head">
        <h1 className="h2">{o.title}</h1>
        <p>{o.intro}</p>
        <div className="row">
          <button type="button" className="btn btn--line" onClick={() => { setTurn(turn + 1); wear(pick(turn + 1)); }}><Icon name="shuffle" size={18} />{o.shuffle}</button>
          {on('share') && <button type="button" className="btn btn--line" onClick={() => openShare({ items: items.map((x) => x.p), path: `/obraz${query(worn)}`, title: t.share.outfit })}><Icon name="share" size={18} />{t.share.title}</button>}
        </div>
      </header>
      <div className="outfit__shelves">
        {PARTS.map((part) => rows[part].length > 0 && worn[part] && <Rail key={part} part={part} items={rows[part]} value={worn[part]} onChange={(id) => wear({ ...worn, [part]: id })} />)}
      </div>
      <div className="outfit__buy">
        <ul ref={lines}>
          {items.map(({ part, p }) => {
            const live = sale.includes(p as typeof sale[number]);
            const size = sizeOf(p);
            return (
              <li key={part} data-missing={(live && p.sizes.length > 0 && !size) || undefined}>
                <p className="tiny">{o.parts[part]}</p>
                <p className="outfit__name"><StageLink to={itemPath(p)}>{p.name[lang]}</StageLink><b>{p.price === null ? t.stage.sample : live ? money(p.price, lang) : t.ui.soldOut}</b></p>
                {live && p.sizes.length > 0 && (
                  <div className="chips" role="group" aria-label={`${t.ui.size}: ${p.name[lang]}`}>
                    {p.sizes.map((s) => <button type="button" className="chip" key={s} aria-pressed={s === size} onClick={() => { setSizes({ ...sizes, [p.id]: s }); remember(sizeKind(p.group), s); setMissing(false); }}>{s}</button>)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {missing && <p className="field__error" role="alert">{t.ui.chooseSize}</p>}
        {sale.length > 0 ? (
          <div className="outfit__act">
            <button type="button" className="pill" onClick={put}><span>{o.put}: {sale.length} {t.ui.pieces}<small>{money(total, lang)}</small></span><i><Icon name="bag" size={18} /></i></button>
          </div>
        ) : (
          <a className="pill" href={telegram(items.map(({ p }) => p.name[lang]).join(', '))} target="_blank" rel="noopener"><span>{t.stage.sampleAsk}</span><i><Icon name="telegram" size={18} /></i></a>
        )}
        <p className="outfit__note">{sale.length === 0 ? o.none : <>{sale.length < items.length && `${o.samples} `}{total >= DELIVERY.freeFrom ? t.cart.reached : <>{t.cart.left} {money(DELIVERY.freeFrom - total, lang)}</>}</>}</p>
      </div>
    </section>
  );
}
