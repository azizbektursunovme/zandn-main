'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { itemPath, shelfViews, turningView } from '@/lib/products';
import { on } from '@/lib/site';
import type { Product } from '@/lib/types';
import { Icon } from '../Icon';
import { Shelf } from '../Shelf';
import { useShop } from '../Shop';
import { Hud } from './Hud';
import { Loupe } from './Loupe';
import { Spin } from './Spin';
import { StageLink } from './StageLink';
import { useSwipe } from './useDrag';
import { useTilt } from './useTilt';
import { closeSizes, SHELF_SIZES } from './Wall';

function Figure({ product: p, at, view: index, turned, onTurn, calm, shade, loupe, onLoupe }: {
  product: Product; at: number; view: number; turned: boolean; onTurn: (turned: boolean) => void; calm: boolean;
  /** In a hand that moves: the shadow is a layer of its own then. */ shade: boolean; loupe: boolean; onLoupe: (on: boolean) => void;
}) {
  const { lang, t } = useShop();
  const view = shelfViews(p)[index] ?? shelfViews(p)[0];
  const [loaded, setLoaded] = useState('');
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => { if (img.current?.complete) setLoaded(view.src); }, [view.src]);
  return (
    <div className="fig" data-fig={p.id} data-at={at} style={{ '--ar': view.w / view.h, '--fit': p.fit } as React.CSSProperties}>
      <Shelf moves />
      <span className="piece" data-part="item" data-turned={turned || undefined} data-loupe={loupe || undefined}>
        {shade && !turned && <Image className="piece__shade" src={view.src} width={view.w} height={view.h} sizes={SHELF_SIZES} alt="" />}
        {/* The small picture from the wall is in the cache already: it holds the place until the large one arrives. */}
        {loaded !== view.src && <Image src={view.src} width={view.w} height={view.h} sizes={SHELF_SIZES} alt="" />}
        <Image ref={img} key={view.src} src={view.src} width={view.w} height={view.h} sizes={closeSizes(view)} quality={82} alt="" draggable={false}
          loading={at === 0 ? 'eager' : 'lazy'} fetchPriority={at === 0 ? 'high' : 'auto'} onLoad={() => setLoaded(view.src)} />
        {loupe && <Loupe view={view} onClose={() => onLoupe(false)} />}
        {at === 0 && p.spin && index === turningView(p) && !calm && !loupe && <Spin spin={p.spin} label={`${p.name[lang]}: ${t.stage.turnKeys}`} onTurn={onTurn} />}
      </span>
    </div>
  );
}

/** One item fills the screen; its neighbours wait at the edges and slide in when chosen. */
export function Closeup({ product, list, leaving, onStep }: { product: Product; list: Product[]; leaving: boolean; onStep: (path: string, replace: boolean) => void }) {
  const { lang, t, openShare } = useShop();
  const root = useRef<HTMLElement>(null);
  const hand = useTilt(root);
  const [loupe, setLoupe] = useState(false);
  const [view, setView] = useState(0);
  const [turned, setTurned] = useState(false);
  const [shown, setShown] = useState(product.id);
  if (shown !== product.id) { setShown(product.id); setView(0); setTurned(false); setLoupe(false); }

  const n = list.length;
  const i = Math.max(0, list.findIndex((p) => p.id === product.id));
  const at = (step: number) => list[(i + step + n) % n];
  const steps = n >= 5 ? [-2, -1, 0, 1, 2] : n >= 3 ? [-1, 0, 1] : [0];

  // Pulled aside, the item gives way to its neighbour. Only the lens keeps the hand for itself; a full turn has its own grip below.
  useSwipe(root, leaving ? null : product.id, n > 1 && !leaving ? (d) => onStep(itemPath(at(d)), true) : undefined, `.hud__buy, .goes, .closeup__tools${loupe ? ', .piece' : ''}`);
  const turns = !!product.spin && view === turningView(product) && !loupe && !leaving;
  const tilt = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || root.current!.hasAttribute('data-dragging')) return;
    const { clientWidth: w, clientHeight: h } = root.current!;
    root.current!.style.setProperty('--rx', String(0.5 - e.clientY / h));
    root.current!.style.setProperty('--ry', String(e.clientX / w - 0.5));
  };

  return (
    <section className="closeup" ref={root} inert={leaving} data-leaving={leaving || undefined} data-tilts={hand.state === 'on' || undefined} data-steps={n > 1 || undefined} onPointerMove={tilt}>
      {/* Fixed DOM order: only `data-at` changes, so an item keeps its element while it slides. */}
      {steps.map((s) => ({ s, p: at(s) })).sort((a, b) => (a.p.id < b.p.id ? -1 : 1)).map(({ s, p }) => (
        <Figure key={p.id} product={p} at={s} view={s === 0 ? view : 0} turned={s === 0 && turned} onTurn={setTurned} calm={leaving} shade={s === 0 && hand.state === 'on'} loupe={s === 0 && loupe && !leaving} onLoupe={setLoupe} />
      ))}
      <Hud key={product.id} product={product} view={view} onView={(v) => { setView(v); setTurned(false); }} />
      <div className="closeup__foot">
        <div className="closeup__tools">
          {loupe && <p className="closeup__hint" role="status">{t.stage.loupeOn}</p>}
          {/* The keyboard turns the item itself. */}
          {turns && <span className="turner" aria-hidden="true" title={t.stage.turn}><b>360°</b></span>}
          {on('loupe') && <button type="button" className="mini" aria-pressed={loupe} aria-label={t.stage.loupe} title={t.stage.loupe} onClick={() => { setLoupe(!loupe); setTurned(false); }}><Icon name="loupe" size={18} /></button>}
          {on('share') && <button type="button" className="mini" aria-label={t.share.title} title={t.share.title} onClick={() => openShare({ items: [product], path: itemPath(product), title: product.name[lang] })}><Icon name="share" size={18} /></button>}
          {hand.state === 'ask' && <button type="button" className="mini" aria-label={t.stage.tilt} title={t.stage.tilt} onClick={hand.ask}><Icon name="tilt" size={18} /></button>}
        </div>
        {n > 1 && (
          <nav className="steps" aria-label={t.stage.around}>
            <StageLink replace className="steps__prev" to={itemPath(at(-1))} aria-label={`${t.ui.prev}: ${at(-1).name[lang]}`}><i><Icon name="left" size={18} /></i></StageLink>
            <p aria-hidden="true">{i + 1}<span> / {n}</span></p>
            <StageLink replace className="steps__next" to={itemPath(at(1))} aria-label={`${t.ui.next}: ${at(1).name[lang]}`}><i><Icon name="right" size={18} /></i></StageLink>
          </nav>
        )}
      </div>
    </section>
  );
}
