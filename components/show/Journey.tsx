'use client';

import { useRef } from 'react';
import type { Block, Doc } from '@/content/docs';
import type { ArtKey } from '@/lib/art';
import { glue } from '@/lib/config';
import { covers, wallPath } from '@/lib/products';
import { GROUPS } from '@/lib/sections';
import { Icon } from '../Icon';
import { useShop } from '../Shop';
import { StageLink } from '../stage/StageLink';
import { useDrag } from '../stage/useDrag';
import { Prop } from './Prop';
import { clamp, useScroll } from './useScroll';

type Stop = { art: ArtKey; title: string; over?: string; text: string[] };

/** The camera walks along the wall as the page scrolls. Without motion the same stops simply stand below each other. */
export function Journey({ doc }: { doc: Doc }) {
  const { lang, t, products } = useShop();
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const first = covers(products);
  const stops: Stop[] = doc.blocks.flatMap((b: Block) => [
    ...(b.p ? [{ art: b.art ?? 'cloth', title: b.h, text: b.p } satisfies Stop] : []),
    ...(b.steps ?? []).map(([title, text, art], i): Stop => ({ art: art ?? 'box', title, over: i === 0 ? b.h : undefined, text: [text] })),
  ]);

  const walks = () => getComputedStyle(root.current!.firstElementChild!).position === 'sticky';
  useScroll(() => {
    const el = root.current!;
    const row = track.current!;
    const places = [...row.children] as HTMLElement[];
    if (!walks()) {
      row.style.transform = '';
      places.forEach((s) => { s.style.removeProperty('--d'); s.dataset.on = ''; });
      return;
    }
    const p = clamp(-el.getBoundingClientRect().top / (el.offsetHeight - window.innerHeight));
    const x = p * (row.scrollWidth - row.parentElement!.clientWidth);
    row.style.transform = `translate3d(${-x}px, 0, 0)`;
    rail.current!.style.transform = `scaleX(${p})`;
    document.querySelector<HTMLElement>('.stage')?.style.setProperty('--pan', p.toFixed(4));
    const mid = x + row.parentElement!.clientWidth / 2;
    for (const s of places) {
      const d = (s.offsetLeft + s.offsetWidth / 2 - mid) / s.offsetWidth;
      s.style.setProperty('--d', clamp(d, -1.5, 1.5).toFixed(3));
      s.toggleAttribute('data-on', Math.abs(d) < 0.52);
    }
  });

  // The wall can be pulled by hand, too: the page scrolls along with it.
  const view = useRef<HTMLDivElement>(null);
  const start = useRef({ y: 0, rate: 1 });
  useDrag(view, {
    can: walks,
    start() { start.current = { y: window.scrollY, rate: (root.current!.offsetHeight - window.innerHeight) / (track.current!.scrollWidth - view.current!.clientWidth) }; },
    move(dx) { window.scrollTo({ top: start.current.y - dx * start.current.rate, behavior: 'instant' }); },
    end() { /* stays where it was pulled */ },
  });

  // A link reached with the keyboard brings its place in front of the camera.
  const follow = (e: React.FocusEvent) => {
    const el = root.current!;
    const stop = (e.target as Element).closest<HTMLElement>('.stop');
    if (!stop || !walks() || !(e.target as Element).matches(':focus-visible')) return;
    const row = track.current!;
    const view = row.parentElement!;
    view.scrollLeft = 0;
    const p = clamp((stop.offsetLeft + stop.offsetWidth / 2 - view.clientWidth / 2) / (row.scrollWidth - view.clientWidth));
    window.scrollTo({ top: el.offsetTop + p * (el.offsetHeight - window.innerHeight), behavior: 'instant' });
  };

  return (
    <section className="journey show" ref={root} onFocus={follow} style={{ '--n': stops.length + 1 } as React.CSSProperties}>
      <div className="journey__view" ref={view}>
        <div className="journey__track" ref={track}>
          <div className="stop stop--first" data-on="">
            <div className="stop__text"><h1 className="h2">{doc.title} {doc.accent}</h1><p>{doc.intro}</p></div>
            <div className="stop__trio">{first.slice(0, 3).map((p) => <Prop key={p.id} of={p} sizes="(min-width: 1000px) 18vw, 32vw" eager />)}</div>
          </div>
          {stops.map((s) => (
            <div className="stop" key={s.title}>
              <div className="stop__text">
                {s.over && <h2 className="stop__over">{s.over}</h2>}
                {s.over || s.title !== stops[0].title ? <h3>{s.title}</h3> : <h2>{s.title}</h2>}
                {s.text.map((x) => <p key={x}>{glue(x)}</p>)}
              </div>
              <Prop of={s.art} />
            </div>
          ))}
          <div className="stop stop--last">
            <div className="stop__text"><h2>{t.stage.pick}</h2><StageLink className="btn" to="/katalog">{t.cart.go}</StageLink></div>
            <ul className="stop__wall">
              {first.map((p) => <li key={p.id}><StageLink to={wallPath(p.group)} className="rack__link"><Prop of={p} sizes="(min-width: 1000px) 10vw, 17vw" /><b>{GROUPS[p.group][lang]}</b></StageLink></li>)}
            </ul>
          </div>
        </div>
        <p className="journey__rail" aria-hidden="true"><i ref={rail} /><Icon name="right" size={18} /></p>
      </div>
    </section>
  );
}
