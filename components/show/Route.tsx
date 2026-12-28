'use client';

import { useRef } from 'react';
import { glue } from '@/lib/config';
import { Box } from './Prop';
import { calm, clamp, useScroll } from './useScroll';

/** Steps along one long shelf: the parcel rides from step to step as the reader comes by, and each one lights up. With `at` it stands at that step. */
export function Route({ steps, title, at }: { steps: [string, string, ...unknown[]][]; title?: string; at?: number }) {
  const root = useRef<HTMLElement>(null);
  useScroll(() => {
    const el = root.current!;
    if (at !== undefined) return;
    const list = el.querySelector('ol')!.getBoundingClientRect();
    const h = window.innerHeight;
    const down = matchMedia('(max-width: 999px)').matches;
    const p = calm() ? 1 : down ? clamp((h * 0.62 - list.top) / list.height) : clamp((h * 0.86 - list.top) / (h * 0.52));
    el.style.setProperty('--p', p.toFixed(4));
    el.querySelectorAll('li').forEach((li, i) => { li.toggleAttribute('data-on', p >= (i - 0.12) / (steps.length - (down ? 0 : 1))); });
  });
  return (
    <section className="route" data-still={at !== undefined || undefined} ref={root} style={{ '--n': steps.length, ...(at !== undefined && { '--p': at / (steps.length - 1) }) } as React.CSSProperties}>
      {title && <h2 className="h2">{title}</h2>}
      <div className="route__line" aria-hidden="true">
        <span className="route__glass" /><span className="route__light" />
        <span className="route__box"><Box sizes="150px" /></span>
      </div>
      <ol>{steps.map(([h, x], i) => <li key={h} data-on={at !== undefined && i <= at ? '' : undefined} aria-current={i === at ? 'step' : undefined}><h3>{h}</h3>{x && <p>{glue(x)}</p>}</li>)}</ol>
    </section>
  );
}
