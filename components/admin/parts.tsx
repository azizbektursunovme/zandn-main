'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { shelfViews } from '@/lib/products';
import type { L10n, Product, ProductImage } from '@/lib/types';
import { Icon } from '../Icon';
import { Shelf } from '../Shelf';
import { usePanel } from './state';

/** A window over the panel. Esc and a click beside it ask `onClose` first: a form with changes may stay open. */
export function Sheet({ label, className = '', onClose, children }: { label: string; className?: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const down = useRef<EventTarget | null>(null);
  useEffect(() => { const el = ref.current!; if (!el.open) el.showModal(); return () => el.close(); }, []);
  return (
    <dialog ref={ref} className={`dialog adm-sheet ${className}`} aria-label={label} onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }}
      onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); } }}
      onPointerDown={(e) => { down.current = e.target; }} onClick={(e) => { if (e.target === e.currentTarget && down.current === e.currentTarget) onClose(); }}>
      <div className="adm-sheet__in">
        <button type="button" className="icon-btn dialog__close" onClick={onClose} aria-label="Yopish"><Icon name="close" /></button>
        {children}
      </div>
    </dialog>
  );
}

export function Switch({ on, onChange, label, note, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; note?: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="adm-switch" disabled={disabled} onClick={() => onChange(!on)}>
      <span><b>{label}</b>{note && <small>{note}</small>}</span><i />
    </button>
  );
}

export function Text({ label, value, onChange, note, error, area, ...rest }: { label: string; value: string; onChange: (v: string) => void; note?: string; error?: string; area?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const id = useId();
  const common = { value, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || note ? id : undefined, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value) } as const;
  return (
    <label className="field">
      <span>{label}</span>
      {area ? <textarea {...common} placeholder={rest.placeholder} maxLength={rest.maxLength} rows={3} /> : <input {...rest} {...common} />}
      {error ? <small id={id} className="field__error" role="alert">{error}</small> : note && <small id={id}>{note}</small>}
    </label>
  );
}

/** The same text in both languages, side by side. */
export function Both({ label, value, onChange, base, error, area, maxLength }: { label: string; value: Partial<L10n>; onChange: (v: L10n) => void; base?: L10n; error?: string; area?: boolean; maxLength?: number }) {
  const set = (lang: 'uz' | 'ru') => (v: string) => onChange({ uz: value.uz ?? '', ru: value.ru ?? '', [lang]: v });
  return (
    <div className="adm-both">
      <Text label={`${label}, o‘zbekcha`} value={value.uz ?? ''} onChange={set('uz')} placeholder={base?.uz} error={error} area={area} maxLength={maxLength} />
      <Text label={`${label}, ruscha`} value={value.ru ?? ''} onChange={set('ru')} placeholder={base?.ru ?? 'Bo‘sh qolsa, o‘zbekchasi chiqadi'} area={area} maxLength={maxLength} />
    </div>
  );
}

export const spaced = (n: number) => (n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : '');
export function Money({ label, value, onChange, note, error }: { label: string; value: number; onChange: (n: number) => void; note?: string; error?: string }) {
  return <Text label={label} inputMode="numeric" value={spaced(value)} onChange={(v) => onChange(Number(v.replace(/\D/g, '').slice(0, 9)))} note={note} error={error} placeholder="0" />;
}

/** A thing on a lit shelf, as the shop will show it. */
export function OnShelf({ view, fit, high = '40svh', frame }: { view: ProductImage; fit: number; high?: string; /** A picture of the full turn in place of the still one. */ frame?: { src: string; at: number[] } }) {
  return (
    <span className="prop adm-prop" data-lit style={{ '--ar': view.w / view.h, '--fit': fit, '--ph': high, '--pw': '86%' } as React.CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element -- just uploaded, wanted at once */}
      <span className="piece" data-frame={frame ? '' : undefined}><img src={view.src} width={view.w} height={view.h} alt="" />{frame && <img className="adm-frame" src={frame.src} alt="" style={{ left: `${frame.at[0] * 100}%`, top: `${frame.at[1] * 100}%`, width: `${frame.at[2] * 100}%`, height: `${frame.at[3] * 100}%` }} />}</span><Shelf />
    </span>
  );
}
export const small = (src: string, w = 240) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
export function Thumb({ p }: { p: Product }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="thumb"><img src={small(shelfViews(p)[0].src, 160)} alt="" loading="lazy" /></span>;
}

/** Chooses things from the shelves. */
export function Pick({ value, max, onChange, not }: { value: string[]; max: number; onChange: (ids: string[]) => void; not?: string }) {
  const { list } = usePanel();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const chosen = value.flatMap((id) => list.find(({ p }) => p.id === id) ?? []);
  const rest = list.filter(({ p, hidden }) => !hidden && p.id !== not && !value.includes(p.id) && `${p.name.uz} ${p.name.ru}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="adm-pick">
      <div className="adm-pick__row">
        {chosen.map(({ p }) => <button type="button" key={p.id} onClick={() => onChange(value.filter((id) => id !== p.id))} aria-label={`Olib tashlash: ${p.name.uz}`}><Thumb p={p} /><i><Icon name="close" size={13} /></i></button>)}
        {value.length < max && <button type="button" className="adm-plus adm-plus--s" aria-expanded={open} aria-label="Mahsulot tanlash" onClick={() => setOpen(!open)}><Icon name="plus" size={20} /></button>}
      </div>
      {open && value.length < max && (
        <div className="adm-pick__list">
          <Text label="Qidirish" type="search" value={q} onChange={setQ} />
          <ul>{rest.map(({ p }) => <li key={p.id}><button type="button" onClick={() => { onChange([...value, p.id]); if (value.length + 1 >= max) setOpen(false); }}><Thumb p={p} /><span>{p.name.uz}</span></button></li>)}</ul>
          {!rest.length && <p>Hech narsa topilmadi.</p>}
        </div>
      )}
    </div>
  );
}

/** The bar under a form that is saved as a whole. */
export function SaveBar({ dirty, busy, onSave, onReset }: { dirty: boolean; busy?: boolean; onSave: () => void; onReset: () => void }) {
  return (
    <div className="adm-savebar" data-on={dirty || undefined} inert={!dirty}>
      <span>Saqlanmagan o‘zgarish bor</span>
      <button type="button" className="btn btn--line" onClick={onReset}>Bekor qilish</button>
      <button type="button" className="btn" disabled={busy} onClick={onSave}>Saqlash</button>
    </div>
  );
}
