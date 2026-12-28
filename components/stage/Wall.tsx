'use client';

import Image, { getImageProps } from 'next/image';
import { useRef } from 'react';
import { money } from '@/lib/config';
import { discount, itemPath, shelfViews, wallPath, type WallKey } from '@/lib/products';
import { GROUPS } from '@/lib/sections';
import type { Product } from '@/lib/types';
import { Shelf } from '../Shelf';
import { useShop } from '../Shop';
import { StageLink } from './StageLink';
import { useSwipe } from './useDrag';

/** Width of an item on the wall and once the camera is close. */
export const SHELF_SIZES = '(min-width: 1000px) 15vw, (min-width: 640px) 28vw, 42vw';
/** Close up the height decides for tall things: trousers are a narrow strip of the window and need a far smaller file than a shoe. Follows --mw and --mh in stage.css. */
export const closeSizes = ({ w, h }: { w: number; h: number }) => `(min-width: 1000px) min(62vw, calc(max(72vh, 450px) * ${(w / h).toFixed(3)})), min(86vw, calc(max(37vh, 240px) * ${(w / h).toFixed(3)}))`;

/** Fetches the large picture while the cursor rests on the shelf, so the close-up starts sharp. */
const warmed = new Set<string>();
function warm(p: Product) {
  const view = shelfViews(p)[0];
  if (warmed.has(view.src)) return;
  warmed.add(view.src);
  const { props } = getImageProps({ src: view.src, width: view.w, height: view.h, sizes: closeSizes(view), quality: 82, alt: '' });
  const img = new window.Image();
  img.sizes = props.sizes!;
  img.srcset = props.srcSet!;
}

function Cell({ product: p, home, eager, i }: { product: Product; home: boolean; eager: boolean; i: number }) {
  const { lang, t } = useShop();
  const view = shelfViews(p)[0];
  const off = discount(p);
  return (
    <li className="cell" data-id={p.id} style={{ '--ar': view.w / view.h, '--fit': p.fit, '--i': i } as React.CSSProperties}>
      <StageLink to={home ? wallPath(p.group) : itemPath(p)} onPointerEnter={home ? undefined : () => warm(p)}>
        <Shelf moves />
        <span className="piece" data-part="item">
          <Image src={view.src} width={view.w} height={view.h} sizes={SHELF_SIZES} alt="" loading={eager ? 'eager' : 'lazy'} />
        </span>
        <span className="cell__cap">
          <b>{home ? GROUPS[p.group][lang] : p.name[lang]}</b>
          {!home && <small>{p.price === null ? t.stage.sample : p.stock < 1 ? t.ui.soldOut : money(p.price, lang)}{off > 0 && p.stock > 0 && ` −${off}%`}</small>}
        </span>
      </StageLink>
    </li>
  );
}

/** Glass shelves with one item each. `head` is the title block in the upper left corner. Pulled aside, a section gives way to the one next to it. */
export function Wall({ wall, items, head, hidden, onStep, children }: { wall: WallKey; items: Product[]; head: React.ReactNode; hidden: boolean; onStep?: (d: 1 | -1) => void; children?: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useSwipe(root, hidden ? null : wall, hidden ? undefined : onStep, '.wall__head');
  // Height of the tallest item in widths of a shelf: a phone wall of shoes needs lower rows than one of coats.
  const tall = Math.max(0.5, ...items.map((p) => { const { w, h } = shelfViews(p)[0]; return (h / w) * p.fit; }));
  return (
    <section className="wall" ref={root} data-wall={wall} data-steps={onStep ? '' : undefined} data-row={items.length <= 5 ? '' : undefined} style={{ '--tall': tall.toFixed(3), '--n': Math.min(items.length, 5) } as React.CSSProperties} inert={hidden}>
      <div className="wall__head">{head}</div>
      {items.length > 0 && <ul className="shelves">{items.map((p, i) => <Cell key={p.id} product={p} home={wall === 'home'} eager={i < 10} i={i} />)}</ul>}
      {children}
    </section>
  );
}
