'use client';

import { useEffect, useRef, useState } from 'react';
import { COLOURS } from '@/lib/colours';
import { slugOf, uzText } from '@/lib/own';
import { ALL_SECTIONS } from '@/lib/sections';
import { sectionName } from '@/lib/site';
import type { GroupKey, L10n, OwnItem, ProductImage, Spin, StoreFile } from '@/lib/types';
import { Icon } from '../Icon';
import { byName, sortFiles, type TurnFile } from './files';
import { Both, Money, OnShelf, Pick, Sheet, small, Switch, Text } from './parts';
import { PhotoEditor, Range } from './PhotoEditor';
import { usePanel } from './state';
import { TurnEditor } from './TurnEditor';

const CLOTHES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
const LEGS = ['28', '29', '30', '31', '32', '33', '34', '36', '38'];
const FEET = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45'];
const SIZES: Record<GroupKey, string[]> = { poyabzal: FEET, futbolka: CLOTHES, polo: CLOTHES, koylak: CLOTHES, kurtka: CLOTHES, svitshot: CLOTHES, jinsi: LEGS, shim: LEGS, sumka: [], aksessuar: [] };
const COUNTRIES: L10n[] = [{ uz: 'Xitoy', ru: 'Китай' }, { uz: 'Turkiya', ru: 'Турция' }, { uz: 'O‘zbekiston', ru: 'Узбекистан' }];
const NO_TEXT: L10n = { uz: '', ru: '' };

const frameOf = (s: Spin, i: number) => `${s.base}/${String(i).padStart(2, '0')}.webp`;

export type Draft = { item: OwnItem; goes: string[]; isNew: boolean; /** The sample whose place it takes. */ instead?: string };

export const blank = (group: GroupKey, instead?: string): Draft => ({
  isNew: true, instead, goes: [],
  item: { id: `own-${Date.now().toString(36)}`, slug: '', name: NO_TEXT, price: 0, oldPrice: null, group, sizes: [], colours: [], stock: 1, images: [], fit: group === 'aksessuar' ? 0.7 : 1 },
});

/** Puts an item into the file: in place of its older self, or at the front of its section, or where the sample stood. */
export function put(s: StoreFile, { item, goes, isNew, instead }: Draft, idsNow: string[]): StoreFile {
  const { [item.id]: _, ...matches } = s.matches;
  const items = s.items.some((x) => x.id === item.id) ? s.items.map((x) => (x.id === item.id ? item : x)) : [item, ...s.items];
  const ids = idsNow.filter((id) => id !== item.id);
  const at = instead ? ids.indexOf(instead) : 0;
  const order = isNew ? { ...s.order, [item.group]: [...ids.slice(0, Math.max(0, at)), item.id, ...ids.slice(Math.max(0, at))] } : s.order;
  return { ...s, items, order, matches: goes.length ? { ...matches, [item.id]: goes } : matches, hidden: [...s.hidden.filter((id) => id !== item.id), ...(instead ? [instead] : [])] };
}

export function ItemForm({ draft, note, onClose }: { draft: Draft; note?: string; onClose: () => void }) {
  const { store, list, save } = usePanel();
  const [it, setIt] = useState<OwnItem>(() => { const { spin, images } = draft.item; return spin && !spin.still ? { ...draft.item, spin: { ...spin, still: (images.find((i) => i.kind === 'studio') ?? images[0])?.src } } : draft.item; });
  const [goes, setGoes] = useState(draft.goes);
  const [dirty, setDirty] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [queue, setQueue] = useState<{ files: Blob[]; at: number; instead?: number } | null>(null);
  const [face, setFace] = useState(0);
  const [size, setSize] = useState('');
  const [over, setOver] = useState(false);
  const [turn, setTurn] = useState<TurnFile | null>(null);
  const [series, setSeries] = useState<File[] | null>(null);
  const [told, setTold] = useState('');
  const [angle, setAngle] = useState(0);
  const [opening, setOpening] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const pickAny = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);

  const set = (more: Partial<OwnItem>) => { setIt((x) => ({ ...x, ...more })); setDirty(true); setAsking(false); };
  const flip = (key: 'sizes' | 'colours', v: string) => set({ [key]: it[key].includes(v) ? it[key].filter((x) => x !== v) : [...it[key], v] });
  const sizes = [...SIZES[it.group], ...it.sizes.filter((s) => !SIZES[it.group].includes(s))];
  const images = it.images;
  const main = images[Math.min(face, images.length - 1)] as ProductImage | undefined;
  const wrong = { name: !it.name.uz.trim() && 'Nomini yozing', price: it.price < 1000 && 'Narxini so‘mda yozing', photo: !images.length && 'Kamida bitta surat, video yoki 3D model qo‘shing', old: !!it.oldPrice && it.oldPrice <= it.price && 'Eski narx yangisidan katta bo‘lishi kerak' };
  const off = it.oldPrice && it.oldPrice > it.price && it.price ? Math.round((1 - it.price / it.oldPrice) * 100) : 0;

  const spin = it.spin;
  const turns = !!spin && main?.src === spin.still;
  // Turned by the slider, the frames have to be there already.
  useEffect(() => { if (spin) for (let i = 0; i < spin.count; i++) new Image().src = frameOf(spin, i); }, [spin]);
  const cutOut = (list: File[]) => {
    const room = 10 - images.length;
    if (list.length > room) setTold(room ? `Bitta mahsulotga 10 tagacha surat sig‘adi, birinchi ${room} tasi olindi.` : 'Bitta mahsulotga 10 tagacha surat sig‘adi. Avval keraksizini o‘chiring.');
    if (room && list.length) setQueue({ files: list.slice(0, room), at: 0 });
  };
  const take = async (files: Iterable<File> | null | undefined) => {
    const chosen = [...(files ?? [])];
    if (!chosen.length || opening) return;
    setTold('');
    setSeries(null);
    setOpening(true);
    const found = await sortFiles(chosen).catch(() => ({ pictures: [], unknown: chosen.map((f) => f.name) }) as Awaited<ReturnType<typeof sortFiles>>);
    setOpening(false);
    if (found.unknown.length) setTold(`Ochib bo‘lmadi: ${found.unknown.slice(0, 3).join(', ')}${found.unknown.length > 3 ? ' va boshqalar' : ''}. Surat (JPG, PNG, HEIC, WebP), video (MP4, MOV, WebM), 3D model (GLB, FBX, OBJ, USDZ, STL) yoki ularning ZIP arxivi bo‘ladi.`);
    if (found.turn && !spin && images.length >= 10) setTold('Bitta mahsulotga 10 tagacha surat sig‘adi. Avval keraksizini o‘chiring.');
    else if (found.turn) setTurn(found.turn);
    else if (found.pictures.length >= 8) setSeries(found.pictures);
    else cutOut(found.pictures);
  };
  /** The front of the turn stands first, in place of the front of an earlier one. */
  const addTurn = (still: ProductImage, made: Spin) => {
    setIt((x) => {
      const old = x.images.findIndex((i) => i.src === x.spin?.still);
      return { ...x, spin: made, images: old >= 0 ? x.images.map((o, i) => (i === old ? still : o)) : [still, ...x.images].slice(0, 10) };
    });
    setFace(Math.max(0, images.findIndex((i) => i.src === spin?.still)));
    setAngle(0);
    setDirty(true);
    setTurn(null);
  };
  const again = async (i: number) => { const res = await fetch(images[i].src); setQueue({ files: [await res.blob()], at: 0, instead: i }); };
  const next = () => setQueue((q) => (q && q.at + 1 < q.files.length ? { ...q, at: q.at + 1 } : null));
  const shift = (i: number, d: number) => { const to = i + d; if (to < 0 || to >= images.length) return; const l = [...images]; [l[i], l[to]] = [l[to], l[i]]; set({ images: l }); setFace(to); };

  const close = () => { if (dirty && !asking) setAsking(true); else onClose(); };
  const send = async () => {
    setChecked(true);
    if (Object.values(wrong).some(Boolean)) { requestAnimationFrame(() => (form.current?.querySelector('[aria-invalid="true"], [data-wrong]') as HTMLElement | null)?.focus()); return; }
    setBusy(true);
    const tidy = (t?: L10n) => ({ uz: uzText(t?.uz.trim() ?? ''), ru: t?.ru.trim() ?? '' });
    const name = tidy(it.name);
    const item: OwnItem = { ...it, name, text: tidy(it.text), slug: it.slug || slugOf(name.uz, it.id) };
    const ids = list.filter(({ p }) => p.group === item.group).map(({ p }) => p.id);
    const ok = await save((s) => put(s, { ...draft, item, goes, isNew: draft.isNew || draft.item.group !== item.group }, ids), draft.isNew ? 'Mahsulot tokchaga qo‘yildi' : 'Mahsulot saqlandi');
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Sheet label={draft.isNew ? 'Yangi mahsulot' : it.name.uz} className="adm-form" onClose={close}>
      <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); void send(); }} onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); void take(e.clipboardData.files); } }}>
        <div className="adm-form__see" data-over={over || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files); }}>
          <div className="adm-form__shelf">
            {main ? <OnShelf view={main} fit={it.fit ?? 1} frame={turns && angle ? { src: frameOf(spin, angle), at: spin.at } : undefined} /> : (
              <div className="adm-kinds" tabIndex={-1} data-wrong={(checked && wrong.photo) || undefined}>
                <button type="button" onClick={() => pick.current!.click()}><Icon name="plus" size={26} /><b>Surat</b><small>JPG, PNG, HEIC, WebP. Fonini panel o‘zi olib tashlaydi</small></button>
                <button type="button" onClick={() => pickAny.current!.click()}><Icon name="turn" size={26} /><b>3D model yoki video</b><small>GLB, FBX, OBJ, USDZ, STL, MP4, MOV yoki ZIP. Saytda 360° aylanadi</small></button>
                <p>Faylni shu yerga sudrab tashlasangiz ham bo‘ladi.</p>
              </div>
            )}
          </div>
          {opening && <p className="adm-note" role="status">Fayl ochilmoqda</p>}
          {told && <p className="field__error" role="alert">{told}</p>}
          {series && (
            <div className="adm-ask" role="group" aria-label="Bu suratlar nima?">
              <p><b>{series.length} ta surat tanlandi.</b> Ular bitta buyumni atrofidan aylantirib olinganmi?</p>
              <button type="button" className="btn" onClick={() => { setTurn({ kind: 'pictures', files: [...series].sort(byName) }); setSeries(null); }}>Ha, 360° qilinsin</button>
              <button type="button" className="btn btn--line" onClick={() => { const list = series; setSeries(null); cutOut(list); }}>Yo‘q, alohida suratlar</button>
            </div>
          )}
          {checked && wrong.photo && <p className="field__error" role="alert">{wrong.photo}</p>}
          <input ref={pick} type="file" accept="image/*,.heic,.heif,.tif,.tiff" multiple hidden onChange={(e) => { void take(e.target.files); e.target.value = ''; }} />
          {/* No list of kinds here: phones would not let a 3D file be chosen. */}
          <input ref={pickAny} type="file" multiple hidden aria-label="3D model yoki video" onChange={(e) => { void take(e.target.files); e.target.value = ''; }} />
          {images.length > 0 && (
            <>
              <ul className="adm-form__photos">
                {images.map((im, i) => (
                  <li key={im.src} data-on={im === main || undefined}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <button type="button" className="thumb" onClick={() => setFace(i)} aria-label={`${i + 1}-surat`} aria-pressed={im === main}><img src={small(im.src, 160)} alt="" />{im.src === spin?.still && <i>360°</i>}</button>
                  </li>
                ))}
                {images.length < 10 && <li><button type="button" className="adm-plus adm-plus--s" onClick={() => pick.current!.click()} aria-label="Yana surat qo‘shish"><Icon name="plus" /></button></li>}
              </ul>
              <div className="chips adm-form__act">
                {!turns && <button type="button" className="chip" onClick={() => void again(images.indexOf(main!))}>Tahrirlash</button>}
                {images.length > 1 && <button type="button" className="chip" disabled={main === images[0]} onClick={() => shift(images.indexOf(main!), -1)} aria-label="Suratni oldinga surish"><Icon name="left" size={16} /></button>}
                {images.length > 1 && <button type="button" className="chip" disabled={main === images.at(-1)} onClick={() => shift(images.indexOf(main!), 1)} aria-label="Suratni orqaga surish"><Icon name="right" size={16} /></button>}
                <button type="button" className="chip" onClick={() => { set({ images: images.filter((x) => x !== main), ...(turns && { spin: undefined }) }); setFace(0); setAngle(0); }}>O‘chirish</button>
              </div>
              {turns && <Range label="Aylantirib ko‘rish" value={Math.round((angle / spin.count) * 360)} min={0} max={Math.round(((spin.count - 1) / spin.count) * 360)} step={360 / spin.count} unit="°" onChange={(v) => setAngle(Math.min(spin.count - 1, Math.round((v / 360) * spin.count)))} />}
              <button type="button" className="btn btn--line adm-turnadd" disabled={!spin && images.length >= 10} onClick={() => pickAny.current!.click()}><Icon name="turn" size={18} />{spin ? '360° ni almashtirish' : '3D model yoki video qo‘shish'}</button>
              <Range label="Tokchadagi kattaligi" value={Math.round((it.fit ?? 1) * 100)} min={30} max={100} unit="%" onChange={(v) => set({ fit: v / 100 })} />
              {it.spin && <Switch label="360° aylanish" note="O‘chirilsa, old surati oddiy surat bo‘lib qoladi" on onChange={() => { set({ spin: undefined }); setAngle(0); }} />}
            </>
          )}
        </div>

        <div className="adm-form__fields">
          <h2 className="dialog__title">{draft.isNew ? 'Yangi mahsulot' : 'Mahsulotni o‘zgartirish'}</h2>
          {note && <p className="adm-note">{note}</p>}
          <Both label="Nomi" value={it.name} onChange={(name) => set({ name })} error={(checked && wrong.name) || undefined} maxLength={90} />
          <div className="field"><span>Bo‘lim</span><div className="chips" role="group" aria-label="Bo‘lim">{ALL_SECTIONS.map((g) => <button type="button" className="chip" key={g} aria-pressed={g === it.group} onClick={() => set({ group: g })}>{sectionName(store.site, g)}</button>)}</div></div>
          <div className="adm-both">
            <Money label="Narxi, so‘m" value={it.price} onChange={(price) => set({ price })} error={(checked && wrong.price) || undefined} />
            <Money label="Eski narxi, chegirma bo‘lsa" value={it.oldPrice ?? 0} onChange={(v) => set({ oldPrice: v || null })} error={(checked && wrong.old) || undefined} note={off ? `Saytda −${off}% bo‘lib chiqadi` : undefined} />
          </div>
          <div className="field">
            <span>O‘lchamlari</span>
            <div className="chips" role="group" aria-label="O‘lchamlari">{sizes.map((s) => <button type="button" className="chip" key={s} aria-pressed={it.sizes.includes(s)} onClick={() => flip('sizes', s)}>{s}</button>)}</div>
            <div className="adm-inline"><input aria-label="Boshqa o‘lcham" placeholder="Boshqa o‘lcham" value={size} maxLength={12} onChange={(e) => setSize(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.currentTarget.nextElementSibling as HTMLElement).click(); } }} />
              <button type="button" className="btn btn--line" onClick={() => { const v = size.trim(); if (v && !it.sizes.includes(v)) set({ sizes: [...it.sizes, v] }); setSize(''); }}>Qo‘shish</button></div>
          </div>
          <div className="field"><span>Ranglari</span><div className="chips" role="group" aria-label="Ranglari">{Object.entries(COLOURS).map(([key, c]) => <button type="button" className="chip" key={key} aria-pressed={it.colours.includes(key)} onClick={() => flip('colours', key)}><i style={{ background: c.hex }} />{key}</button>)}</div></div>
          <div className="adm-both">
            <div className="field"><span>Qoldiq</span><div className="adm-inline">
              <span className="qty"><button type="button" aria-label="Kamaytirish" disabled={it.stock < 1} onClick={() => set({ stock: it.stock - 1 })}><Icon name="minus" size={16} /></button>
                <input aria-label="Qoldiq, dona" inputMode="numeric" value={it.stock} onChange={(e) => set({ stock: Number(e.target.value.replace(/\D/g, '').slice(0, 5)) })} />
                <button type="button" aria-label="Ko‘paytirish" onClick={() => set({ stock: it.stock + 1 })}><Icon name="plus" size={16} /></button></span>
              <button type="button" className="chip" aria-pressed={it.stock === 0} onClick={() => set({ stock: it.stock ? 0 : 1 })}>Tugagan</button></div></div>
            <div className="field"><span>Qayerda ishlab chiqarilgan</span><div className="chips">{COUNTRIES.map((c) => <button type="button" className="chip" key={c.uz} aria-pressed={it.country?.uz === c.uz} onClick={() => set({ country: it.country?.uz === c.uz ? undefined : c })}>{c.uz}</button>)}</div></div>
          </div>
          <Both label="Tavsifi" area value={it.text ?? NO_TEXT} onChange={(text) => set({ text })} maxLength={2000} />
          <div className="field"><span>Bunga mos keladi</span><small>Tanlanmasa, sayt bo‘lim va rangga qarab o‘zi topadi.</small><Pick value={goes} max={3} not={it.id} onChange={(v) => { setGoes(v); setDirty(true); }} /></div>
          <Switch label="Saytda ko‘rinsin" note={it.hidden ? 'Hozir faqat panelda turadi' : undefined} on={!it.hidden} onChange={(v) => set({ hidden: !v || undefined })} />
          {it.slug && <Text label="Havolasi" value={`/mahsulot/${it.slug}`} onChange={() => {}} readOnly />}
        </div>

        <footer className="adm-form__foot">
          {asking && <p role="alert">O‘zgarishlar saqlanmagan.</p>}
          <button type="button" className="btn btn--line" onClick={asking ? onClose : close}>{asking ? 'Saqlamay yopish' : 'Bekor qilish'}</button>
          <button type="submit" className="btn" disabled={busy}><i className="busy" data-on={busy ? '' : undefined} />{draft.isNew ? 'Tokchaga qo‘yish' : 'Saqlash'}</button>
        </footer>
      </form>
      {turn && <TurnEditor file={turn} onDone={addTurn} onPicture={(picture) => { setTurn(null); if (images.length < 10) setQueue({ files: [picture], at: 0 }); }} onClose={() => setTurn(null)} />}
      {queue && <PhotoEditor key={queue.at} file={queue.files[queue.at]} step={queue.files.length > 1 ? `${queue.at + 1}/${queue.files.length}` : undefined} onClose={next}
        onDone={(im) => { setIt((x) => ({ ...x, images: queue.instead === undefined ? [...x.images, im] : x.images.map((o, i) => (i === queue.instead ? im : o)) })); setFace(queue.instead ?? images.length); setDirty(true); next(); }} />}
    </Sheet>
  );
}
