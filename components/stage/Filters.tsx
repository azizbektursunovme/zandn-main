'use client';

import { useMemo, useState } from 'react';
import { models } from '@/lib/dict';
import { NO_FILTERS, sortSizes, type Filters, type Sort } from '@/lib/filters';
import type { Product } from '@/lib/types';
import { Dialog } from '../Dialog';
import { Icon } from '../Icon';
import { useShop } from '../Shop';

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** Size, colour, price and order of the wall. The shelves behind the sheet follow every change. */
export function FilterButton({ items, found, filters: f, onChange }: { items: Product[]; found: number; filters: Filters; onChange: (f: Filters) => void }) {
  const { lang, t } = useShop();
  const c = t.catalog;
  const [sheet, setSheet] = useState(false);
  const sizes = useMemo(() => sortSizes(items.flatMap((p) => p.sizes)), [items]);
  const colours = useMemo(() => [...new Map(items.flatMap((p) => p.colours).map((x) => [x.name.uz, x])).values()], [items]);
  const priced = items.some((p) => p.price !== null);
  const active = f.sizes.length + f.colours.length + Number(!!(f.min || f.max)) + Number(f.sale) + Number(!!f.q);
  const set = (patch: Partial<Filters>) => onChange({ ...f, ...patch });
  const price = (key: 'min' | 'max', word: string) => (
    <input type="number" inputMode="numeric" min={0} step={10000} placeholder={word} aria-label={`${c.price}, ${word}`} value={f[key] ?? ''} onChange={(e) => set({ [key]: e.target.valueAsNumber || null })} />
  );

  return (
    <div className="wall__tools">
      <button type="button" className="filter-btn" onClick={() => setSheet(true)}><Icon name="sliders" size={16} />{t.stage.filter}{active > 0 && <b>{active}</b>}</button>
      {f.q && <button type="button" className="filter-btn" onClick={() => set({ q: '' })}>«{f.q}»<Icon name="close" size={12} /></button>}
      <Dialog open={sheet} onClose={() => setSheet(false)} className="drawer" label={c.filters} closeLabel={t.ui.close}>
        <h2 className="dialog__title">{c.filters}</h2>
        <div className="drawer__scroll filters">
          {priced && <fieldset>
            <legend>{c.sort}</legend>
            <div className="chips">{(Object.keys(c.sorts) as Sort[]).map((s) => <button type="button" key={s} className="chip" aria-pressed={f.sort === s} onClick={() => set({ sort: s })}>{c.sorts[s]}</button>)}</div>
          </fieldset>}
          {sizes.length > 0 && (
            <fieldset>
              <legend>{c.size}</legend>
              <div className="chips">{sizes.map((s) => <button type="button" key={s} className="chip" aria-pressed={f.sizes.includes(s)} onClick={() => set({ sizes: toggle(f.sizes, s) })}>{s}</button>)}</div>
            </fieldset>
          )}
          {colours.length > 1 && (
            <fieldset>
              <legend>{c.colour}</legend>
              <div className="chips">{colours.map((x) => <button type="button" key={x.name.uz} className="chip" aria-pressed={f.colours.includes(x.name.uz)} onClick={() => set({ colours: toggle(f.colours, x.name.uz) })}><i style={{ background: x.hex }} />{x.name[lang]}</button>)}</div>
            </fieldset>
          )}
          {priced && <fieldset>
            <legend>{c.price}</legend>
            <div className="filters__price">{price('min', c.from)}{price('max', c.to)}</div>
          </fieldset>}
          {items.some((p) => p.oldPrice) && <label className="check"><input type="checkbox" checked={f.sale} onChange={(e) => set({ sale: e.target.checked })} />{c.saleOnly}</label>}
        </div>
        <div className="drawer__foot">
          <button type="button" className="btn btn--wide" onClick={() => setSheet(false)}>{c.show}: {models(found, lang)}</button>
          {(active > 0 || f.sort !== 'yangi') && <button type="button" className="text-btn" onClick={() => onChange(NO_FILTERS)}>{c.reset}</button>}
        </div>
      </Dialog>
    </div>
  );
}
