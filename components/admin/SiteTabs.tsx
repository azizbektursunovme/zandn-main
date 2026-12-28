'use client';

import { useRef, useState } from 'react';
import type { Block, Doc } from '@/content/docs';
import { ALL_SECTIONS } from '@/lib/sections';
import { BASE_CONTACT, BASE_DELIVERY, BASE_NAMES, BASE_PAYMENTS, baseText, SITE_PARTS, SITE_TEXTS } from '@/lib/site';
import { fromOwn } from '@/lib/own';
import type { GroupKey, L10n, Lang, Review, SiteSettings, StoreFile } from '@/lib/types';
import { Icon } from '../Icon';
import { Both, Money, Pick, SaveBar, Sheet, Switch, Text, Thumb } from './parts';
import { readPhoto, toBlob } from './raster';
import { upload, usePanel } from './state';

const site = (change: (x: SiteSettings) => Partial<SiteSettings>) => (s: StoreFile): StoreFile => ({ ...s, site: { ...s.site, ...change(s.site) } });
const without = <T,>(list: T[], x: T, off: boolean) => (off ? [...list.filter((y) => y !== x), x] : list.filter((y) => y !== x));
const swap = <T,>(list: T[], i: number, d: number) => { const l = [...list]; const to = i + d; if (to < 0 || to >= l.length) return list; [l[i], l[to]] = [l[to], l[i]]; return l; };

/** A copy of something in the file to work on, until it is saved. When the file changes underneath, an untouched copy follows. */
function useCopy<T>(source: T) {
  const [own, setOwn] = useState<T | null>(null);
  return { value: own ?? source, set: (v: T) => setOwn(v), dirty: own !== null && JSON.stringify(own) !== JSON.stringify(source), reset: () => setOwn(null) };
}

/* ---- what is on the site ---- */

export function PartsTab() {
  const { store, save, busy } = usePanel();
  const { sections, off } = store.site;
  const order = [...sections.order, ...ALL_SECTIONS.filter((g) => !sections.order.includes(g))];
  const names = useCopy(sections.names);
  const setSections = (more: Partial<SiteSettings['sections']>, done: string) => void save(site((x) => ({ sections: { ...x.sections, ...more } })), done);
  const last = order.length - sections.off.length <= 1;
  return (
    <div className="adm-page">
      <section>
        <h2 className="h3">Sayt qismlari</h2>
        <p className="adm-note">Yoqmagan qismni o‘chiring: u saytdan darhol yo‘qoladi. Istalgan payt qaytarsa bo‘ladi.</p>
        <div className="adm-switches">{SITE_PARTS.map(([key, label, note]) => <Switch key={key} label={label} note={note} on={!off.includes(key)} onChange={(v) => void save(site((x) => ({ off: without(x.off, key, !v) })), v ? `${label}: yoqildi` : `${label}: o‘chirildi`)} />)}</div>
      </section>
      <section>
        <h2 className="h3">Bo‘limlar</h2>
        <p className="adm-note">Nomi, tartibi va ko‘rinishi. O‘chirilgan bo‘limdagi mahsulotlar ham saytda chiqmaydi.</p>
        <ol className="adm-rows">
          {order.map((g, i) => {
            const on = !sections.off.includes(g);
            const name = names.value[g] ?? {};
            const put = (lang: Lang) => (e: React.ChangeEvent<HTMLInputElement>) => names.set({ ...names.value, [g]: { uz: name.uz ?? '', ru: name.ru ?? '', [lang]: e.target.value } });
            return (
              <li key={g} data-off={!on || undefined}>
                <span className="adm-move">
                  <button type="button" disabled={!i} aria-label={`${BASE_NAMES[g].uz}: yuqoriga`} onClick={() => setSections({ order: swap(order, i, -1) }, 'Tartib saqlandi')}><Icon name="up" size={16} /></button>
                  <button type="button" disabled={i === order.length - 1} aria-label={`${BASE_NAMES[g].uz}: pastga`} onClick={() => setSections({ order: swap(order, i, 1) }, 'Tartib saqlandi')}><Icon name="down" size={16} /></button>
                </span>
                <input aria-label={`${BASE_NAMES[g].uz}, o‘zbekcha nomi`} value={name.uz ?? ''} placeholder={BASE_NAMES[g].uz} maxLength={30} onChange={put('uz')} />
                <input aria-label={`${BASE_NAMES[g].uz}, ruscha nomi`} value={name.ru ?? ''} placeholder={BASE_NAMES[g].ru} maxLength={30} onChange={put('ru')} />
                <Switch label={on ? 'Ko‘rinadi' : 'Yashirin'} on={on} disabled={on && last} onChange={(v) => setSections({ off: without(sections.off, g as GroupKey, !v) }, v ? 'Bo‘lim qaytdi' : 'Bo‘lim yashirildi')} />
              </li>
            );
          })}
        </ol>
      </section>
      <SaveBar dirty={names.dirty} busy={busy} onReset={names.reset} onSave={() => void save(site((x) => ({ sections: { ...x.sections, names: names.value } })), 'Nomlar saqlandi').then((ok) => { if (ok) names.reset(); })} />
    </div>
  );
}

/* ---- texts ---- */

const PAGES: [string, string][] = [['haqida', 'Biz haqimizda'], ['yetkazish', 'Yetkazish va to‘lov'], ['qaytarish', 'Qaytarish'], ['olcham-jadvali', 'O‘lcham jadvali'], ['aloqa', 'Aloqa'], ['oferta', 'Oferta'], ['maxfiylik', 'Maxfiylik']];

export function TextsTab() {
  const { store, base, save, busy } = usePanel();
  const texts = useCopy(store.site.texts);
  const [page, setPage] = useState('haqida');
  const [lang, setLang] = useState<Lang>('uz');
  const own = store.docs[lang]?.[page];
  const [docs, setDocs] = useState<Record<string, Doc>>({});
  const key = `${lang}/${page}`;
  const doc = docs[key] ?? own ?? base.docs[lang][page];
  const set = (d: Doc) => setDocs({ ...docs, [key]: d });
  const changed = Object.entries(docs).filter(([k, d]) => { const [l, p] = k.split('/') as [Lang, string]; return JSON.stringify(d) !== JSON.stringify(store.docs[l]?.[p] ?? base.docs[l][p]); });
  const block = (i: number, more: Partial<Block>) => set({ ...doc, blocks: doc.blocks.map((b, n) => (n === i ? { ...b, ...more } : b)) });
  const saveAll = () => void save((s) => {
    const next: StoreFile['docs'] = { uz: { ...s.docs.uz }, ru: { ...s.docs.ru } };
    for (const [k, d] of changed) { const [l, p] = k.split('/') as [Lang, string]; next[l]![p] = d; }
    return { ...s, docs: next, site: { ...s.site, texts: texts.value } };
  }, 'Matnlar saqlandi').then((ok) => { if (ok) { setDocs({}); texts.reset(); } });
  const original = () => void save((s) => { const { [page]: _, ...rest } = s.docs[lang] ?? {}; return { ...s, docs: { ...s.docs, [lang]: rest } }; }, 'Asl matn qaytdi').then((ok) => { if (ok) { const { [key]: _, ...rest } = docs; setDocs(rest); } });
  return (
    <div className="adm-page">
      <section>
        <h2 className="h3">Sahifalar matni</h2>
        <div className="chips" role="group" aria-label="Sahifa">{PAGES.map(([k, name]) => <button type="button" className="chip" key={k} aria-pressed={k === page} onClick={() => setPage(k)}>{name}</button>)}</div>
        <div className="chips" role="group" aria-label="Til">{(['uz', 'ru'] as const).map((l) => <button type="button" className="chip" key={l} aria-pressed={l === lang} onClick={() => setLang(l)}>{l === 'uz' ? 'O‘zbekcha' : 'Ruscha'}</button>)}
          {own && <button type="button" className="chip" onClick={original}>Asl matnni qaytarish</button>}</div>
        <p className="adm-note">Narx, muddat, telefon va Telegram nomi matnga «Do‘kon» bo‘limidan o‘zi qo‘yiladi. Bu yerda ularning asl ko‘rinishi turadi.</p>
        <div className="adm-doc">
          <div className="adm-both"><Text label="Sarlavha" value={doc.title} maxLength={80} onChange={(title) => set({ ...doc, title })} /><Text label="Sarlavhaning davomi" value={doc.accent} maxLength={80} onChange={(accent) => set({ ...doc, accent })} /></div>
          <Text label="Kirish matni" area value={doc.intro} maxLength={600} onChange={(intro) => set({ ...doc, intro })} />
          {doc.blocks.map((b, i) => (
            <fieldset className="adm-block" key={i}>
              <div className="adm-block__top"><Text label="Bo‘lim sarlavhasi" value={b.h} maxLength={160} onChange={(h) => block(i, { h })} />
                <span className="adm-move"><button type="button" disabled={!i} aria-label="Yuqoriga" onClick={() => set({ ...doc, blocks: swap(doc.blocks, i, -1) })}><Icon name="up" size={16} /></button><button type="button" disabled={i === doc.blocks.length - 1} aria-label="Pastga" onClick={() => set({ ...doc, blocks: swap(doc.blocks, i, 1) })}><Icon name="down" size={16} /></button>
                  {!(page === 'olcham-jadvali' && b.table) && <button type="button" aria-label={`Bo‘limni olib tashlash: ${b.h}`} onClick={() => set({ ...doc, blocks: doc.blocks.filter((_, n) => n !== i) })}><Icon name="bin" size={16} /></button>}</span></div>
              {(['p', 'yes', 'no'] as const).map((k) => b[k] && <Lines key={k} label={k === 'p' ? 'Matn' : k === 'yes' ? 'Ha ro‘yxati' : 'Yo‘q ro‘yxati'} list={b[k]!} onChange={(v) => block(i, { [k]: v })} />)}
              {b.steps && <Pairs label={['Qadam', 'Izohi']} list={b.steps} onChange={(v) => block(i, { steps: v as Block['steps'] })} />}
              {b.faq && <Pairs label={['Savol', 'Javob']} list={b.faq} onChange={(v) => block(i, { faq: v as [string, string][] })} />}
              {b.table && (
                <div className="adm-table"><table><thead><tr>{b.table.head.map((h, c) => <th key={c}><input aria-label={`${c + 1}-ustun nomi`} value={h} onChange={(e) => block(i, { table: { ...b.table!, head: b.table!.head.map((x, n) => (n === c ? e.target.value : x)) } })} /></th>)}<td /></tr></thead>
                  <tbody>{b.table.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => <td key={c}><input aria-label={`${row[0]}, ${b.table!.head[c]}`} value={cell} onChange={(e) => block(i, { table: { ...b.table!, rows: b.table!.rows.map((x, n) => (n === r ? x.map((y, m) => (m === c ? e.target.value : y)) : x)) } })} /></td>)}
                    <td><button type="button" className="adm-x" aria-label={`Qatorni olib tashlash: ${row[0]}`} onClick={() => block(i, { table: { ...b.table!, rows: b.table!.rows.filter((_, n) => n !== r) } })}><Icon name="close" size={14} /></button></td></tr>)}</tbody></table>
                  <button type="button" className="text-btn" onClick={() => block(i, { table: { ...b.table!, rows: [...b.table!.rows, b.table!.head.map(() => '')] } })}>Qator qo‘shish</button></div>
              )}
            </fieldset>
          ))}
          <div className="chips"><button type="button" className="chip" onClick={() => set({ ...doc, blocks: [...doc.blocks, { h: '', p: [''] }] })}><Icon name="plus" size={16} />Matnli bo‘lim</button><button type="button" className="chip" onClick={() => set({ ...doc, blocks: [...doc.blocks, { h: '', faq: [['', '']] }] })}><Icon name="plus" size={16} />Savol-javob</button></div>
        </div>
      </section>
      <section>
        <h2 className="h3">Qisqa yozuvlar</h2>
        <p className="adm-note">Bo‘sh maydonda saytning o‘z yozuvi turadi, u xira ko‘rinib turibdi.</p>
        <div className="adm-texts">{SITE_TEXTS.map(([k, label]) => <Both key={k} label={label} value={texts.value[k] ?? {}} base={{ uz: baseText('uz', k), ru: baseText('ru', k) }} maxLength={400} onChange={(v) => { const { [k]: _, ...rest } = texts.value; texts.set(v.uz || v.ru ? { ...rest, [k]: v } : rest); }} />)}</div>
      </section>
      <SaveBar dirty={texts.dirty || changed.length > 0} busy={busy} onReset={() => { texts.reset(); setDocs({}); }} onSave={saveAll} />
    </div>
  );
}

function Lines({ label, list, onChange }: { label: string; list: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="adm-lines">
      {list.map((x, i) => <div key={i}><textarea aria-label={`${label}, ${i + 1}`} rows={label === 'Matn' ? 3 : 1} value={x} onChange={(e) => onChange(list.map((y, n) => (n === i ? e.target.value : y)))} /><button type="button" className="adm-x" aria-label={`Olib tashlash: ${label}, ${i + 1}`} onClick={() => onChange(list.filter((_, n) => n !== i))}><Icon name="close" size={14} /></button></div>)}
      <button type="button" className="text-btn" onClick={() => onChange([...list, ''])}>{label === 'Matn' ? 'Xatboshi qo‘shish' : 'Qator qo‘shish'}</button>
    </div>
  );
}
function Pairs({ label, list, onChange }: { label: [string, string]; list: readonly (readonly [string, string, ...unknown[]])[]; onChange: (v: unknown[]) => void }) {
  const set = (i: number, at: 0 | 1, v: string) => onChange(list.map((x, n) => (n === i ? (at ? [x[0], v, ...x.slice(2)] : [v, ...x.slice(1)]) : x)));
  return (
    <div className="adm-lines">
      {list.map((x, i) => <div key={i}><span><input aria-label={`${label[0]}, ${i + 1}`} placeholder={label[0]} value={x[0]} onChange={(e) => set(i, 0, e.target.value)} /><textarea aria-label={`${label[1]}, ${i + 1}`} placeholder={label[1]} rows={2} value={x[1]} onChange={(e) => set(i, 1, e.target.value)} /></span><button type="button" className="adm-x" aria-label={`Olib tashlash: ${x[0]}`} onClick={() => onChange(list.filter((_, n) => n !== i))}><Icon name="close" size={14} /></button></div>)}
      <button type="button" className="text-btn" onClick={() => onChange([...list, ['', '']])}>{label[0]} qo‘shish</button>
    </div>
  );
}

/* ---- the shop ---- */

export function ShopTab() {
  const { store, save, busy } = usePanel();
  const copy = useCopy({ contact: { ...pickText(BASE_CONTACT), ...store.site.contact }, delivery: { ...BASE_DELIVERY, ...store.site.delivery }, payOff: store.site.payOff });
  const { contact, delivery, payOff } = copy.value;
  const c = (key: keyof typeof contact) => (v: string) => copy.set({ ...copy.value, contact: { ...contact, [key]: v } });
  const d = (more: Partial<typeof delivery>) => copy.set({ ...copy.value, delivery: { ...delivery, ...more } });
  return (
    <div className="adm-page">
      <section>
        <h2 className="h3">Aloqa</h2>
        <div className="adm-both"><Text label="Telefon" type="tel" value={contact.phone} onChange={c('phone')} /><Text label="Ikkinchi telefon" type="tel" value={contact.phone2} onChange={c('phone2')} note="Bo‘sh qolsa, saytda chiqmaydi" /></div>
        <div className="adm-both"><Text label="Telegram" value={contact.telegram} onChange={c('telegram')} note="Buyurtmalar shu manzilga yoziladi" /><Text label="Instagram" value={contact.instagram} onChange={c('instagram')} /></div>
        <div className="adm-both"><Text label="Email" type="email" value={contact.email} onChange={c('email')} note="Bo‘sh qolsa, saytda chiqmaydi" /></div>
      </section>
      <section>
        <h2 className="h3">Yetkazish</h2>
        <div className="adm-both"><Money label="Yetkazish narxi, so‘m" value={delivery.price} onChange={(price) => d({ price })} /><Money label="Shu summadan bepul, so‘m" value={delivery.freeFrom} onChange={(freeFrom) => d({ freeFrom })} /></div>
        <div className="adm-both"><Text label="Kelish muddati, kun" value={delivery.leadDays} onChange={(leadDays) => d({ leadDays })} note="Masalan: 7–14" /></div>
      </section>
      <section>
        <h2 className="h3">To‘lov usullari</h2>
        <div className="adm-switches">{BASE_PAYMENTS.map((p) => <Switch key={p.key} label={p.name.uz} note={p.note.uz} on={!payOff.includes(p.key)} disabled={!payOff.includes(p.key) && BASE_PAYMENTS.length - payOff.length < 2} onChange={(v) => copy.set({ ...copy.value, payOff: without(payOff, p.key, !v) })} />)}</div>
      </section>
      <SaveBar dirty={copy.dirty} busy={busy} onReset={copy.reset} onSave={() => {
        const changed = <T extends object>(now: T, was: T) => Object.fromEntries(Object.entries(now).filter(([k, v]) => v !== was[k as keyof T])) as Partial<T>;
        void save(site(() => ({ contact: changed(contact, pickText(BASE_CONTACT)), delivery: changed(delivery, BASE_DELIVERY), payOff })), 'Do‘kon sozlamalari saqlandi').then((ok) => { if (ok) copy.reset(); });
      }} />
    </div>
  );
}
const pickText = ({ phone, phone2, telegram, instagram, email }: typeof BASE_CONTACT) => ({ phone, phone2, telegram, instagram, email });

/* ---- a collection with an opening time ---- */

/** Tashkent has one time all year round. */
const toLocal = (at: string) => new Date(Date.parse(at) + 5 * 3_600_000).toISOString().slice(0, 16);
export function DropTab() {
  const { store, save, busy } = usePanel();
  const none: { at: string; title: L10n; items: string[] } = { at: '', title: { uz: '', ru: '' }, items: [] };
  const copy = useCopy(store.drop ?? none);
  const d = copy.value;
  const open = store.drop && Date.parse(store.drop.at) <= Date.now();
  return (
    <div className="adm-page">
      <section>
        <h2 className="h3">Yangi kolleksiya</h2>
        <p className="adm-note">Belgilangan vaqtgacha bu mahsulotlar saytda ko‘rinmaydi: «Yangi kolleksiya» sahifasida qorong‘i tokchalar va sanoq turadi. Vaqti kelganda chiroqlar yonib, ular sotuvga chiqadi.</p>
        {store.drop && <p><b>{open ? 'Kolleksiya ochilgan.' : 'Kolleksiya kutilmoqda.'}</b></p>}
        <Both label="Nomi" value={d.title} maxLength={60} onChange={(title) => copy.set({ ...d, title })} />
        <div className="adm-both"><Text label="Ochilish vaqti, Toshkent bo‘yicha" type="datetime-local" value={d.at ? toLocal(d.at) : ''} onChange={(v) => copy.set({ ...d, at: v ? `${v}:00+05:00` : '' })} /></div>
        <div className="field"><span>Mahsulotlari</span><Pick value={d.items} max={30} onChange={(items) => copy.set({ ...d, items })} /></div>
        {store.drop && <button type="button" className="btn btn--line" onClick={() => void save((s) => ({ ...s, drop: null }), 'Kolleksiya bekor qilindi').then((ok) => { if (ok) copy.reset(); })}>Kolleksiyani bekor qilish</button>}
      </section>
      <SaveBar dirty={copy.dirty} busy={busy} onReset={copy.reset} onSave={() => void save((s) => ({ ...s, drop: d }), 'Kolleksiya saqlandi').then((ok) => { if (ok) copy.reset(); })} />
    </div>
  );
}

/* ---- reviews ---- */

export function ReviewsTab() {
  const { store, list, save, say } = usePanel();
  const [form, setForm] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const isNew = form && !store.reviews.some((r) => r.id === form.id);
  const photo = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try {
      const r = await readPhoto(f, 1200);
      const c = document.createElement('canvas');
      c.width = r.w; c.height = r.h;
      c.getContext('2d')!.putImageData(new ImageData(r.data as Uint8ClampedArray<ArrayBuffer>, r.w, r.h), 0, 0);
      const image = await upload(await toBlob(c));
      setForm((x) => x && { ...x, photo: { ...image, kind: 'photo' } });
    } catch (e) { say((e as Error).message, true); }
    setBusy(false);
  };
  const send = async () => {
    const r = form!;
    if (await save((s) => ({ ...s, reviews: s.reviews.some((x) => x.id === r.id) ? s.reviews.map((x) => (x.id === r.id ? r : x)) : [r, ...s.reviews] }), 'Fikr saqlandi')) setForm(null);
  };
  return (
    <div className="adm-page">
      <section>
        <h2 className="h3">Xaridorlar fikri</h2>
        <p className="adm-note">Faqat haqiqiy xaridor yozgan fikrni, uning roziligi bilan qo‘ying. Fikr bo‘lmasa, blok saytda chiqmaydi.</p>
        <button type="button" className="btn" onClick={() => setForm({ id: `r${Date.now().toString(36)}`, name: '', text: '', date: new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10) })}><Icon name="plus" size={18} />Fikr qo‘shish</button>
        <ul className="adm-list">
          {store.reviews.map((r) => (
            <li key={r.id} data-off={r.hidden || undefined}>
              <div><b>{r.name}</b>{r.city && `, ${r.city}`}<p>{r.text}</p></div>
              <span className="adm-cell__act">
                <button type="button" aria-label={`Tahrirlash: ${r.name}`} title="Tahrirlash" onClick={() => setForm(r)}><Icon name="pen" size={16} /></button>
                <button type="button" aria-label={`${r.hidden ? 'Ko‘rsatish' : 'Yashirish'}: ${r.name}`} title={r.hidden ? 'Ko‘rsatish' : 'Yashirish'} onClick={() => void save((s) => ({ ...s, reviews: s.reviews.map((x) => (x.id === r.id ? { ...x, hidden: !r.hidden || undefined } : x)) }))}><Icon name={r.hidden ? 'eye' : 'eyeoff'} size={16} /></button>
                <button type="button" aria-label={`O‘chirish: ${r.name}`} title="O‘chirish" onClick={() => void save((s) => ({ ...s, reviews: s.reviews.filter((x) => x.id !== r.id) }), 'Fikr o‘chirildi')}><Icon name="bin" size={16} /></button>
              </span>
            </li>
          ))}
        </ul>
      </section>
      {form && (
        <Sheet label="Fikr" className="adm-small" onClose={() => setForm(null)}>
          <h2 className="dialog__title">{isNew ? 'Yangi fikr' : 'Fikrni o‘zgartirish'}</h2>
          <Text label="Ismi" value={form.name} maxLength={60} onChange={(name) => setForm({ ...form, name })} />
          <Text label="Matni" area value={form.text} maxLength={800} onChange={(text) => setForm({ ...form, text })} />
          <div className="adm-both"><Text label="Shahri" value={form.city ?? ''} maxLength={40} onChange={(city) => setForm({ ...form, city })} /><Text label="Sanasi" type="date" value={form.date ?? ''} onChange={(date) => setForm({ ...form, date })} /></div>
          <label className="field"><span>Qaysi mahsulot haqida</span><select value={form.product ?? ''} onChange={(e) => setForm({ ...form, product: e.target.value || undefined })}><option value="">Umumiy</option>{list.filter(({ p }) => p.source !== 'sample').map(({ p }) => <option key={p.id} value={p.id}>{p.name.uz}</option>)}</select></label>
          <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { void photo(e.target.files?.[0]); e.target.value = ''; }} />
          <div className="adm-inline"><button type="button" className="btn btn--line" disabled={busy} onClick={() => file.current!.click()}>{busy ? 'Yuklanmoqda' : form.photo ? 'Suratni almashtirish' : 'Surat qo‘shish'}</button>{form.photo && <button type="button" className="text-btn" onClick={() => setForm({ ...form, photo: undefined })}>Suratni olib tashlash</button>}</div>
          <button type="button" className="btn btn--wide" disabled={busy || !form.name.trim() || !form.text.trim()} onClick={() => void send()}>Saqlash</button>
        </Sheet>
      )}
    </div>
  );
}

/* ---- the bin ---- */

export function BinTab() {
  const { store, save } = usePanel();
  return (
    <div className="adm-page">
      <section>
        <h2 className="h3">O‘chirilganlar</h2>
        <p className="adm-note">{store.trash.length ? 'Oxirgi 60 ta mahsulot shu yerda turadi va istalgan payt qaytadi.' : 'Hozir bo‘sh. O‘chirilgan mahsulotlar shu yerga tushadi.'}</p>
        <ul className="adm-list">
          {store.trash.map(({ at, item }, i) => (
            <li key={item.id + at}>
              <Thumb p={fromOwn(item)} />
              <div><b>{item.name.uz}</b><p>{new Date(at).toLocaleDateString('ru-RU')} o‘chirilgan</p></div>
              <button type="button" className="chip" onClick={() => void save((s) => ({ ...s, items: [item, ...s.items.filter((a) => a.id !== item.id)], trash: s.trash.filter((_, n) => n !== i), hidden: s.hidden.filter((id) => id !== item.id) }), 'Mahsulot tokchaga qaytdi')}>Qaytarish</button>
              <button type="button" className="chip" onClick={() => void save((s) => ({ ...s, trash: s.trash.filter((_, n) => n !== i) }), 'Butunlay o‘chirildi')}>Butunlay o‘chirish</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
