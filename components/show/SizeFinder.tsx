'use client';

import { useId, useRef, useState } from 'react';
import type { Block } from '@/content/docs';
import { sizeKind } from '@/lib/match';
import type { GroupKey } from '@/lib/types';
import { Icon } from '../Icon';
import { useShop } from '../Shop';
import { Prop } from './Prop';
import { clamp } from './useScroll';

/** Pixels of tape per centimetre. */
const CM = 26;
const low = (cell: string) => parseFloat(cell);
const high = (cell: string) => parseFloat(cell.split('–').at(-1)!);

/** Pull the tape to your own measure and the size appears. Reads the same tables that stand below it on the page. */
export function SizeFinder({ tables, title, intro }: { tables: Block[]; title: string; intro: string }) {
  const { t, products, mine, remember } = useShop();
  const f = t.finder;
  const [tab, setTab] = useState(0);
  const groups: GroupKey[] = ['futbolka', 'jinsi', 'poyabzal'];
  const { head, rows } = tables[tab].table!;
  // One number per row (length of a foot) or a range; on a border the larger size fits better.
  const ranges = rows[0][1].includes('–');
  const min = low(rows[0][1]);
  const max = high(rows.at(-1)![1]);
  const [values, setValues] = useState(() => tables.map(({ table }) => high(table!.rows[Math.floor(table!.rows.length / 2)][1]) - (table!.rows[0][1].includes('–') ? 2 : 0)));
  const value = values[tab];
  const step = ranges ? 1 : 0.5;
  const set = (v: number) => setValues((all) => all.map((old, i) => (i === tab ? clamp(Math.round(v / step) * step, min, max) : old)));
  const row = ranges ? rows.findLast((r) => low(r[1]) <= value)! : rows.find((r) => low(r[1]) >= value)!;
  const item = products.find((p) => p.group === groups[tab]);
  const kind = sizeKind(groups[tab]);
  const kept = !!kind && mine[kind] === row[0];
  const drag = useRef<{ x: number; v: number } | null>(null);
  const id = useId();
  const marks = Array.from({ length: Math.floor(max) - Math.ceil(min) + 11 }, (_, i) => Math.ceil(min) - 5 + i);

  return (
    <section className="finder show">
      <div className="finder__head"><h1 className="h2">{title}</h1><p>{intro}</p></div>
      <div className="finder__item" aria-hidden="true" style={{ '--grow': 0.78 + 0.22 * ((value - min) / (max - min)) } as React.CSSProperties}>
        {item && <Prop key={tab} of={item} lit eager />}
      </div>
      <div className="finder__tool">
        <div className="chips" role="group" aria-label={t.product.category}>
          {tables.map((b, i) => <button type="button" key={b.h} className="chip" aria-pressed={i === tab} onClick={() => setTab(i)}>{b.h}</button>)}
        </div>
        <div className="finder__label"><label htmlFor={id}>{f.measure[tab]}</label><b>{value} {f.unit}</b></div>
        <div className="tape"
          onPointerDown={(e) => { drag.current = { x: e.clientX, v: value }; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.dataset.held = ''; }}
          onPointerMove={(e) => { if (drag.current) set(drag.current.v - (e.clientX - drag.current.x) / CM); }}
          onPointerUp={(e) => { drag.current = null; delete e.currentTarget.dataset.held; }} onPointerCancel={(e) => { drag.current = null; delete e.currentTarget.dataset.held; }}>
          <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} aria-valuetext={`${value} ${f.unit}, ${t.ui.size} ${row[0]}`} />
          <div className="tape__band" aria-hidden="true" style={{ transform: `translateX(${-(value - marks[0]) * CM}px)`, width: (marks.length - 1) * CM }}>
            {marks.filter((m) => m % 2 === 0).map((m) => <i key={m} style={{ left: (m - marks[0]) * CM }}>{m}</i>)}
          </div>
        </div>
        <p className="finder__hint">{f.pull}</p>
        <div className="finder__out" role="status">
          <p>{f.yours}<b key={row[0]}>{row[0]}</b></p>
          <dl>{head.slice(1).map((h, i) => <div key={h}><dt>{h}</dt><dd>{row[i + 1]}</dd></div>)}</dl>
        </div>
        <div className="finder__keep"><button type="button" className="btn btn--line" aria-pressed={kept} onClick={() => remember(kind, row[0])}>{kept && <Icon name="check" size={18} />}{f.keep}</button><p role="status">{kept && f.kept}</p></div>
      </div>
    </section>
  );
}
