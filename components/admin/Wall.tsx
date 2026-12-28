'use client';

import { useMemo, useRef, useState } from 'react';
import { inGroup, slugOf, toOwn, type Shown } from '@/lib/own';
import { shelfViews } from '@/lib/products';
import { ALL_SECTIONS } from '@/lib/sections';
import { sectionName } from '@/lib/site';
import type { GroupKey, OwnItem, StoreFile } from '@/lib/types';
import { Icon } from '../Icon';
import { Shelf } from '../Shelf';
import { blank, ItemForm, type Draft } from './ItemForm';
import { Money, Sheet, small, spaced, Switch } from './parts';
import { usePanel } from './state';

type Show = 'all' | 'mine' | 'hidden' | 'out';
const FILTERS: [Show, string][] = [['all', 'Hammasi'], ['mine', 'Sotuvdagilar'], ['hidden', 'Yashirilgan'], ['out', 'Tugagan']];
const passes = ({ p, hidden }: Shown, show: Show) => show === 'all' || (show === 'mine' ? p.source !== 'sample' && !hidden : show === 'hidden' ? hidden : p.source !== 'sample' && p.stock < 1);

/** Takes things off the shelves or puts them back. */
const hide = (s: StoreFile, ids: string[], off: boolean): StoreFile => ({
  ...s, items: s.items.map((a) => (ids.includes(a.id) ? { ...a, hidden: off || undefined } : a)),
  hidden: off ? [...new Set([...s.hidden, ...ids.filter((id) => !s.items.some((a) => a.id === id))])] : s.hidden.filter((id) => !ids.includes(id)),
});
/** Own items go to the bin; what belongs to the store or is a sample is only hidden, there is nothing of ours to delete. */
const remove = (s: StoreFile, ids: string[], stored: string[]): StoreFile => {
  const gone = s.items.filter((a) => ids.includes(a.id));
  return { ...s, items: s.items.filter((a) => !ids.includes(a.id)), trash: [...gone.map((item) => ({ at: new Date().toISOString(), item })), ...s.trash].slice(0, 60), hidden: [...new Set([...s.hidden, ...ids.filter((id) => !gone.some((a) => a.id === id) || stored.includes(id))])] };
};
const thousand = (n: number) => Math.max(1000, Math.round(n / 1000) * 1000);

export function ItemsTab() {
  const { store, base, list, save } = usePanel();
  const [at, setAt] = useState<GroupKey | 'home'>('home');
  const [q, setQ] = useState('');
  const [show, setShow] = useState<Show>('all');
  const [form, setForm] = useState<{ draft: Draft; note?: string } | null>(null);
  const [sample, setSample] = useState<Shown | null>(null);
  const [many, setMany] = useState<string[] | null>(null);
  const [cut, setCut] = useState(false);
  const [percent, setPercent] = useState(20);
  const [held, setHeld] = useState<{ id: string; x: number; y: number; over: string | null } | null>(null);
  const drag = useRef<{ id: string; x: number; y: number; on: boolean } | null>(null);
  const moved = useRef(false);

  const word = q.trim().toLowerCase();
  const order = [...store.site.sections.order, ...ALL_SECTIONS.filter((g) => !store.site.sections.order.includes(g))];
  const stored = useMemo(() => base.store.map((p) => p.id), [base.store]);
  const counts = useMemo(() => Object.fromEntries(FILTERS.map(([k]) => [k, list.filter((x) => passes(x, k)).length])) as Record<Show, number>, [list]);
  const home = at === 'home' && !word && show === 'all' && !many;
  const cells: Shown[] = home ? order.flatMap((g) => inGroup(list, g).find((x) => !x.hidden) ?? [])
    : list.filter((x) => (word ? `${x.p.name.uz} ${x.p.name.ru} ${x.p.sku}`.toLowerCase().includes(word) : at === 'home' || x.p.group === at) && passes(x, show));
  const empty = home ? order.filter((g) => !store.site.sections.off.includes(g) && !inGroup(list, g).some((x) => !x.hidden)) : [];
  const sortable = !home && at !== 'home' && !word && show === 'all' && !many;
  const add = (g: GroupKey, instead?: string) => { setSample(null); setForm({ draft: blank(g, instead) }); };

  const edit = (x: Shown) => {
    const own = store.items.find((a) => a.id === x.p.id);
    if (!own && x.p.source === 'sample') { setSample(x); return; }
    setForm({
      draft: { item: own ?? { ...toOwn(x.p), hidden: x.hidden || undefined }, goes: store.matches[x.p.id] ?? [], isNew: false },
      note: own ? undefined : 'Bu mahsulot eski do‘kondan keladi. Saqlasangiz, narxi va qoldig‘i shu yerdan boshqariladi va eski do‘kondagi o‘zgarishlarga ergashmaydi.',
    });
  };
  const copy = (x: Shown) => {
    const own: OwnItem = store.items.find((a) => a.id === x.p.id) ?? toOwn(x.p);
    const { id } = blank(own.group).item;
    setForm({ draft: { item: { ...own, id, slug: slugOf(own.name.uz, id), hidden: undefined, spin: undefined }, goes: store.matches[x.p.id] ?? [], isNew: true }, note: 'Nusxa. Nomi, rangi yoki suratini almashtirib saqlang.' });
  };
  const place = (id: string, to: string) => {
    if (at === 'home' || id === to) return;
    const ids = inGroup(list, at).map(({ p }) => p.id);
    const [from, target] = [ids.indexOf(id), ids.indexOf(to)];
    ids.splice(from, 1);
    ids.splice(target, 0, id);
    void save((s) => ({ ...s, order: { ...s.order, [at]: ids } }), target === 0 ? 'Birinchi tokchaga o‘tdi, bosh sahifada ham shu turadi' : 'Tartib saqlandi');
  };
  const mark = (id: string) => setMany((m) => (m!.includes(id) ? m!.filter((x) => x !== id) : [...m!, id]));

  const press = (e: React.PointerEvent, id: string) => { moved.current = false; if (sortable && e.button === 0 && e.pointerType === 'mouse') drag.current = { id, x: e.clientX, y: e.clientY, on: false }; };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const [x, y] = [e.clientX - d.x, e.clientY - d.y];
    if (!d.on) { if (Math.hypot(x, y) < 8) return; d.on = true; e.currentTarget.setPointerCapture(e.pointerId); }
    moved.current = true;
    const under = document.elementsFromPoint(e.clientX, e.clientY).map((el) => el.closest<HTMLElement>('.adm-cell[data-id]')?.dataset.id).find((id) => id && id !== d.id) ?? null;
    setHeld({ id: d.id, x, y, over: under });
  };
  const drop = () => { if (held?.over) place(held.id, held.over); drag.current = null; setHeld(null); };

  const fill = 5 - ((cells.length + empty.length) % 5);
  const onlyOwn = (many ?? []).filter((id) => list.some(({ p }) => p.id === id && p.source !== 'sample'));
  return (
    <section className="adm-items">
      <div className="adm-bar">
        <nav className="adm-sections" aria-label="Bo‘limlar">
          <button type="button" aria-current={at === 'home' || undefined} onClick={() => { setAt('home'); setQ(''); }}>Bosh devor</button>
          {order.map((g) => <button type="button" key={g} aria-current={at === g || undefined} data-off={store.site.sections.off.includes(g) || undefined} onClick={() => { setAt(g); setQ(''); }}>{sectionName(store.site, g)}</button>)}
        </nav>
        <div className="adm-tools">
          <label className="adm-search"><Icon name="search" size={18} /><input type="search" placeholder="Mahsulot qidirish" aria-label="Mahsulot qidirish" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          <select aria-label="Qaysilari ko‘rinsin" value={show} onChange={(e) => setShow(e.target.value as Show)}>{FILTERS.map(([k, name]) => <option key={k} value={k}>{name} ({counts[k]})</option>)}</select>
          <button type="button" className="filter-btn" aria-pressed={!!many} onClick={() => setMany(many ? null : [])}><Icon name={many ? 'close' : 'check'} size={16} />{many ? 'Tugatish' : 'Bir nechtasini tanlash'}</button>
          <button type="button" className="btn adm-add" onClick={() => add(at === 'home' ? order[0] : at)}><Icon name="plus" size={18} />Mahsulot qo‘shish</button>
        </div>
      </div>

      {many && (
        <div className="adm-many" role="group" aria-label="Tanlanganlar bilan">
          <b>{many.length} ta tanlandi</b>
          <button type="button" className="chip" onClick={() => setMany(cells.map(({ p }) => p.id))}>Hammasini tanlash</button>
          <button type="button" className="chip" disabled={!many.length} onClick={() => { void save((s) => hide(s, many, true), `${many.length} ta mahsulot yashirildi`); setMany([]); }}>Yashirish</button>
          <button type="button" className="chip" disabled={!many.length} onClick={() => { void save((s) => hide(s, many, false), `${many.length} ta mahsulot qaytdi`); setMany([]); }}>Ko‘rsatish</button>
          <button type="button" className="chip" disabled={!onlyOwn.length} onClick={() => setCut(true)}>Chegirma</button>
          <button type="button" className="chip" disabled={!many.length} onClick={() => { void save((s) => remove(s, many, stored), `${many.length} ta mahsulot olib tashlandi`); setMany([]); }}>O‘chirish</button>
        </div>
      )}

      <ul className="adm-wall">
        {cells.map((x, i) => {
          const { p, hidden, copy: mine } = x;
          const view = shelfViews(p)[0];
          const status = [hidden && 'Yashirin', p.source === 'sample' ? 'Namuna' : p.source === 'store' ? 'Eski do‘kondan' : mine && 'O‘zgartirilgan', p.source !== 'sample' && p.stock < 1 && 'Tugagan'].filter(Boolean).join(', ');
          const on = many?.includes(p.id);
          const lifted = held?.id === p.id;
          return (
            <li key={p.id} className="cell adm-cell" data-id={p.id} data-hidden={hidden || undefined} data-lit={on || held?.over === p.id || undefined} data-lifted={lifted || undefined}
              style={{ '--ar': view.w / view.h, '--fit': p.fit, ...(lifted && { '--dx': `${held.x}px`, '--dy': `${held.y}px` }) } as React.CSSProperties}>
              <button type="button" className="adm-cell__open" aria-pressed={many ? !!on : undefined} data-grab={sortable || undefined}
                aria-label={home ? `${sectionName(store.site, p.group)} bo‘limini ochish` : many ? `Tanlash: ${p.name.uz}` : `Tahrirlash: ${p.name.uz}`}
                onPointerDown={(e) => press(e, p.id)} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => { drag.current = null; setHeld(null); }}
                onClick={() => { if (moved.current) return; if (many) mark(p.id); else if (home) setAt(p.group); else edit(x); }}>
                <Shelf />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="piece"><img src={small(view.src, 420)} width={view.w} height={view.h} alt="" loading={i < 10 ? 'eager' : 'lazy'} draggable={false} /></span>
                {many && <i className="adm-cell__mark" data-on={on || undefined}><Icon name="check" size={16} /></i>}
              </button>
              <div className="adm-cell__cap">
                <b>{home ? sectionName(store.site, p.group) : p.name.uz}</b>
                <small>{home ? `${inGroup(list, p.group).filter((c) => !c.hidden).length} ta buyum` : <>{p.price ? `${spaced(p.price)} so‘m` : ''}{p.price && status ? ' · ' : ''}{status}</>}</small>
                {!home && !many && (
                  <span className="adm-cell__act">
                    {sortable && <button type="button" disabled={i === 0} aria-label={`Oldinga surish: ${p.name.uz}`} title="Oldinga" onClick={() => place(p.id, cells[i - 1].p.id)}><Icon name="left" size={16} /></button>}
                    {sortable && <button type="button" disabled={i === cells.length - 1} aria-label={`Orqaga surish: ${p.name.uz}`} title="Orqaga" onClick={() => place(p.id, cells[i + 1].p.id)}><Icon name="right" size={16} /></button>}
                    <button type="button" aria-label={`${hidden ? 'Ko‘rsatish' : 'Yashirish'}: ${p.name.uz}`} title={hidden ? 'Ko‘rsatish' : 'Yashirish'} onClick={() => void save((s) => hide(s, [p.id], !hidden), hidden ? 'Tokchaga qaytdi' : 'Tokchadan olindi')}><Icon name={hidden ? 'eye' : 'eyeoff'} size={16} /></button>
                    {p.source !== 'sample' && <button type="button" aria-label={`Nusxa olish: ${p.name.uz}`} title="Nusxa olish" onClick={() => copy(x)}><Icon name="copy" size={16} /></button>}
                    {mine && <button type="button" aria-label={`Eski do‘kondagi holatiga qaytarish: ${p.name.uz}`} title="Eski do‘kondagi holatiga qaytarish" onClick={() => void save((s) => ({ ...s, items: s.items.filter((a) => a.id !== p.id) }), 'Eski do‘kondagi holatiga qaytdi')}><Icon name="turn" size={16} /></button>}
                    {p.source === 'own' && <button type="button" aria-label={`O‘chirish: ${p.name.uz}`} title="O‘chirish" onClick={() => void save((s) => remove(s, [p.id], stored), 'Mahsulot o‘chirildi')}><Icon name="bin" size={16} /></button>}
                  </span>
                )}
              </div>
            </li>
          );
        })}
        {empty.map((g) => <Plus key={g} label={sectionName(store.site, g)} onClick={() => add(g)} />)}
        {!word && show === 'all' && !many && Array.from({ length: fill }, (_, i) => <Plus key={`+${i}`} onClick={() => add(at === 'home' ? order[0] : at)} />)}
      </ul>
      {!cells.length && (word || show !== 'all') && <p className="adm-none">Hech narsa topilmadi.</p>}
      {at !== 'home' && sortable && cells.length > 1 && <p className="adm-note adm-hint">Birinchi turgan buyum bosh sahifada ham chiqadi. Tartibni sichqoncha bilan sudrab yoki o‘q tugmalari bilan o‘zgartiring.</p>}
      <div className="adm-samples">
        <Switch label="Namuna buyumlar" note="Tokchalar bo‘sh turmasligi uchun qo‘yilgan, sotilmaydi" on={store.settings.samples} onChange={(v) => void save((s) => ({ ...s, settings: { ...s.settings, samples: v } }), v ? 'Namunalar qaytdi' : 'Hamma namuna olindi')} />
        <Switch label="Eski do‘kon mahsulotlari" note={base.reached ? `zandn.uz saytidan keladigan ${base.store.length} ta brendsiz mahsulot` : 'Eski do‘kon hozir javob bermayapti'} on={store.settings.store} onChange={(v) => void save((s) => ({ ...s, settings: { ...s.settings, store: v } }), v ? 'Eski do‘kon mahsulotlari qaytdi' : 'Eski do‘kon mahsulotlari olindi')} />
      </div>

      {form && <ItemForm key={form.draft.item.id} draft={form.draft} note={form.note} onClose={() => setForm(null)} />}
      {sample && (
        <Sheet label={sample.p.name.uz} className="adm-small" onClose={() => setSample(null)}>
          <h2 className="dialog__title">{sample.p.name.uz}</h2>
          <p>Bu namuna: narxi yo‘q va sotilmaydi. O‘rniga haqiqiy mahsulot qo‘ysangiz, u aynan shu tokchada turadi.</p>
          <button type="button" className="btn btn--wide" onClick={() => add(sample.p.group, sample.p.id)}><Icon name="plus" size={18} />O‘rniga mahsulot qo‘yish</button>
          <button type="button" className="btn btn--line btn--wide" onClick={() => { const { p, hidden } = sample; setSample(null); void save((s) => hide(s, [p.id], !hidden), hidden ? 'Namuna qaytdi' : 'Namuna olib tashlandi'); }}>{sample.hidden ? 'Tokchaga qaytarish' : 'Tokchadan olib tashlash'}</button>
        </Sheet>
      )}
      {cut && (
        <Sheet label="Chegirma" className="adm-small" onClose={() => setCut(false)}>
          <h2 className="dialog__title">{onlyOwn.length} ta mahsulotga chegirma</h2>
          <Money label="Chegirma, foizda" value={percent} onChange={(n) => setPercent(Math.min(90, n))} note="Hozirgi narx eski narx bo‘lib qoladi, yangisi 1 000 so‘mgacha yaxlitlanadi. Yuqorida chegirma bo‘lsa, asl narxdan hisoblanadi." />
          <button type="button" className="btn btn--wide" disabled={!percent} onClick={() => { setCut(false); void discount(onlyOwn, percent); }}>−{percent}% qo‘yish</button>
          <button type="button" className="btn btn--line btn--wide" onClick={() => { setCut(false); void discount(onlyOwn, 0); }}>Chegirmani olib tashlash</button>
        </Sheet>
      )}
    </section>
  );

  /** Store items become own ones first: their price is set here from then on. */
  function discount(ids: string[], off: number) {
    setMany([]);
    const from = list.filter(({ p, hidden }) => ids.includes(p.id) && (off > 0 || p.oldPrice) && !hidden);
    const change = (a: OwnItem): OwnItem => { const full = a.oldPrice ?? a.price; return { ...a, price: off ? thousand(full * (1 - off / 100)) : full, oldPrice: off ? full : null }; };
    return save((s) => ({
      ...s, items: [...s.items.map((a) => (from.some(({ p }) => p.id === a.id) ? change(a) : a)), ...from.filter(({ p }) => !s.items.some((a) => a.id === p.id)).map(({ p }) => change(toOwn(p)))],
    }), off ? `${from.length} ta mahsulotga −${off}% qo‘yildi` : 'Chegirma olib tashlandi');
  }
}

function Plus({ label, onClick }: { label?: string; onClick: () => void }) {
  return (
    <li className="cell adm-cell adm-cell--empty">
      <button type="button" className="adm-cell__open" aria-label={label ? `${label}: mahsulot qo‘shish` : 'Mahsulot qo‘shish'} onClick={onClick}><Shelf /><span className="adm-plus"><Icon name="plus" size={26} /></span></button>
      {label && <div className="adm-cell__cap"><b>{label}</b><small>Hali bo‘sh</small></div>}
    </li>
  );
}
