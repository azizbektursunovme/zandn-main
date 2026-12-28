import 'server-only';
import policy from '@/content/catalog-policy.json';
import { DOC_SLUGS, type Block, type Doc } from '@/content/docs';
import { ART } from './art';
import { COLOURS } from './colours';
import { brandIn } from './policy.mjs';
import { ALL_SECTIONS } from './sections';
import { BASE_PAYMENTS, SITE_PARTS, SITE_TEXTS } from './site';
import type { GroupKey, L10n, Lang, OwnItem, ProductImage, Review, SiteSettings, Spin, StoreFile } from './types';

/** Said to the person at the panel, in their words. */
export class Wrong extends Error {}

type Any = Record<string, unknown>;
const obj = (v: unknown): Any => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Any) : {});
const arr = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const text = (v: unknown, max: number, lines = false) => (typeof v === 'string'
  ? v.toWellFormed().replace(lines ? /[\u0000-\u0009\u000b-\u001f]/g : /[\u0000-\u001f]+/g, lines ? '' : ' ').trim().slice(0, max) : '');
const num = (v: unknown, min: number, max: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
const l10n = (v: unknown, max: number, lines = false): L10n => ({ uz: text(obj(v).uz, max, lines), ru: text(obj(v).ru, max, lines) });
const words = (v: unknown, count: number, max: number) => [...new Set(arr(v, count).map((x) => text(x, max)).filter(Boolean))];
const groups = (v: unknown) => [...new Set(arr(v, 20).filter((g): g is GroupKey => (ALL_SECTIONS as readonly unknown[]).includes(g)))];
const when = (v: unknown) => (typeof v === 'string' && Number.isFinite(Date.parse(v)) ? v.slice(0, 40) : new Date().toISOString());

/** Only pictures of this site: what was uploaded, or what lies in /public. */
const SRC = /^\/(media\/[a-f0-9]{24}\.webp|(products|samples)\/[\w.-]+\.webp)$/;
const picture = (v: unknown): ProductImage[] => {
  const { src, w, h, kind } = obj(v);
  return typeof src === 'string' && SRC.test(src) && Number(w) > 0 && Number(h) > 0 ? [{ src, w: Math.round(Number(w)), h: Math.round(Number(h)), kind: kind === 'photo' ? 'photo' : 'studio' }] : [];
};
const turn = (v: unknown): Spin | undefined => {
  const { base, count, w, h, at, still } = obj(v);
  return typeof base === 'string' && /^\/(spin\/[\w-]+|media\/[a-f0-9]{24})$/.test(base) && Array.isArray(at) && at.length === 4 && at.every(Number.isFinite) ? { base, count: num(count, 1, 120), w: num(w, 1, 4000), h: num(h, 1, 4000), at: at as number[], ...(typeof still === 'string' && SRC.test(still) && { still }) } : undefined;
};

function item(v: unknown): OwnItem {
  const raw = obj(v);
  const name = l10n(raw.name, 90);
  const say = (what: string) => new Wrong(`${name.uz || 'Mahsulot'}: ${what}`);
  if (!name.uz) throw say('nomini yozing.');
  if (!name.ru) name.ru = name.uz;
  const id = text(raw.id, 40);
  const slug = text(raw.slug, 90);
  if (!/^[\w-]+$/.test(id) || !/^[a-z0-9-]+$/.test(slug)) throw say('manzili noto‘g‘ri.');
  const [group] = groups([raw.group]);
  if (!group) throw say('bo‘limini tanlang.');
  const price = Math.round(num(raw.price, 0, 1e9));
  if (price < 1000) throw say('narxini so‘mda yozing.');
  const old = Math.round(num(raw.oldPrice, 0, 1e9));
  const images = arr(raw.images, 10).flatMap(picture);
  if (!images.length) throw say('kamida bitta surat kerak.');
  const body = l10n(raw.text, 2000, true);
  const country = l10n(raw.country, 40);
  const brand = brandIn([name.uz, name.ru, body.uz, body.ru], policy.brands);
  if (brand) throw say(`matnida «${brand}» brendi bor. Begona brendli mahsulot bu saytga qo‘yilmaydi.`);
  const spin = turn(raw.spin);
  const others = arr(raw.otherColours, 10).flatMap(picture);
  return {
    id, slug, name, price, oldPrice: old > price ? old : null, group, images,
    sizes: words(raw.sizes, 40, 12), colours: words(raw.colours, 12, 30).filter((c) => Object.hasOwn(COLOURS, c)), stock: Math.round(num(raw.stock, 0, 99_999)), fit: Math.round(num(raw.fit ?? 1, 0.2, 1) * 100) / 100,
    ...(body.uz && { text: { uz: body.uz, ru: body.ru || body.uz } }), ...(country.uz && { country: { uz: country.uz, ru: country.ru || country.uz } }),
    ...(raw.hidden === true && { hidden: true }), ...(spin && { spin }), ...(others.length && { otherColours: others }),
  };
}

const MEASURE = /^\d+(\.\d+)?(–\d+(\.\d+)?)?$/;
function doc(v: unknown, slug: string): Doc {
  const raw = obj(v);
  const blocks = arr(raw.blocks, 60).map((b): Block => {
    const r = obj(b);
    const h = text(r.h, 160);
    if (!h) throw new Wrong('Matnlar: har bir bo‘limning sarlavhasi bo‘lishi kerak.');
    const list = (x: unknown) => arr(x, 40).map((s) => text(s, 3000)).filter(Boolean);
    const pairs = (x: unknown) => arr(x, 40).flatMap((p) => { const [a, c, art] = Array.isArray(p) ? p : []; const [q, w] = [text(a, 200), text(c, 3000)]; return q ? [Object.hasOwn(ART, art as string) ? [q, w, art] : [q, w]] : []; });
    const t = obj(r.table);
    const head = arr(t.head, 8).map((x) => text(x, 60));
    const rows = arr(t.rows, 60).map((x) => arr(x, 8).map((c) => text(c, 120))).filter((x) => x.length === head.length);
    if (r.table && slug === 'olcham-jadvali' && (rows.length < 3 || rows.some((x) => !x[0] || x.slice(1).some((c) => !MEASURE.test(c))))) throw new Wrong(`${h}: jadvalda o‘lchamlar «82–86» yoki «25.5» ko‘rinishida bo‘lishi kerak.`);
    return {
      ...(typeof r.id === 'string' && /^[\w-]+$/.test(r.id) && { id: r.id }), h, ...(typeof r.art === 'string' && Object.hasOwn(ART, r.art) && { art: r.art as Block['art'] }),
      ...(Array.isArray(r.p) && list(r.p).length && { p: list(r.p) }), ...(Array.isArray(r.yes) && list(r.yes).length && { yes: list(r.yes) }), ...(Array.isArray(r.no) && list(r.no).length && { no: list(r.no) }),
      ...(Array.isArray(r.steps) && pairs(r.steps).length && { steps: pairs(r.steps) as Block['steps'] }), ...(Array.isArray(r.faq) && pairs(r.faq).length && { faq: pairs(r.faq) as Block['faq'] }),
      ...(r.table && rows.length ? { table: { head, rows } } : {}),
    };
  });
  const title = text(raw.title, 80);
  if (!title) throw new Wrong('Matnlar: sahifa sarlavhasini yozing.');
  if (slug === 'olcham-jadvali' && blocks.filter((b) => b.table).length !== 3) throw new Wrong('O‘lcham jadvali: uchta jadvalning hammasi kerak, o‘lcham topish shularga qarab ishlaydi.');
  return { title, accent: text(raw.accent, 80), intro: text(raw.intro, 600), description: text(raw.description, 300), blocks, ...(raw.contacts === true && { contacts: true }) };
}

function site(v: unknown): SiteSettings {
  const raw = obj(v);
  const s = obj(raw.sections);
  const c = obj(raw.contact);
  const d = obj(raw.delivery);
  const contact: SiteSettings['contact'] = {};
  for (const key of ['phone', 'phone2'] as const) {
    if (typeof c[key] !== 'string') continue;
    const n = text(c[key], 24);
    if (n && (!/^\+?[\d ()-]+$/.test(n) || n.replace(/\D/g, '').length < 9)) throw new Wrong(`Telefon raqami to‘liq emas: ${n}`);
    if (!n && key === 'phone') throw new Wrong('Asosiy telefon raqamini yozing.');
    contact[key] = n;
  }
  for (const key of ['telegram', 'instagram'] as const) {
    if (typeof c[key] !== 'string') continue;
    const n = text(c[key], 200).replace(/^@|^https?:\/\/(www\.)?(t\.me|instagram\.com)\//i, '').replace(/[/?].*$/, '');
    if (!/^[\w.]{3,40}$/.test(n)) throw new Wrong(`${key === 'telegram' ? 'Telegram' : 'Instagram'} nomini tekshiring.`);
    contact[key] = n;
  }
  if (typeof c.email === 'string') {
    const n = text(c.email, 80);
    if (n && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(n)) throw new Wrong('Email manzilini tekshiring.');
    contact.email = n;
  }
  const lead = text(d.leadDays, 12).replace(/\s*-\s*/, '–');
  if (lead && !/^\d{1,3}(–\d{1,3})?$/.test(lead)) throw new Wrong('Muddatni «7–14» ko‘rinishida yozing.');
  const names: SiteSettings['sections']['names'] = {};
  for (const g of ALL_SECTIONS) { const n = l10n(obj(s.names)[g], 30); if (n.uz || n.ru) names[g] = n; }
  const off = groups(s.off);
  if (off.length >= ALL_SECTIONS.length) throw new Wrong('Kamida bitta bo‘lim ochiq qolishi kerak.');
  const payOff = words(raw.payOff, 20, 20).filter((k) => BASE_PAYMENTS.some((p) => p.key === k));
  if (payOff.length >= BASE_PAYMENTS.length) throw new Wrong('Kamida bitta to‘lov usuli qolishi kerak.');
  const texts: SiteSettings['texts'] = {};
  for (const [key] of SITE_TEXTS) { const n = l10n(obj(raw.texts)[key], 400); if (n.uz || n.ru) texts[key] = n; }
  return {
    off: words(raw.off, 60, 20).filter((k) => SITE_PARTS.some(([p]) => p === k)),
    sections: { order: groups(s.order), off, names }, contact, payOff, texts,
    delivery: { ...(d.price !== undefined && { price: Math.round(num(d.price, 0, 1e7)) }), ...(d.freeFrom !== undefined && { freeFrom: Math.round(num(d.freeFrom, 1, 1e9)) }), ...(lead && { leadDays: lead }) },
  };
}

function review(v: unknown, i: number): Review {
  const r = obj(v);
  const [name, body] = [text(r.name, 60), text(r.text, 800, true)];
  if (!name || !body) throw new Wrong('Fikr: ism va matnni yozing.');
  const [photo] = picture(r.photo);
  return {
    id: text(r.id, 40) || `r${i}`, name, text: body, ...(text(r.city, 40) && { city: text(r.city, 40) }), ...(/^\d{4}-\d\d-\d\d$/.test(String(r.date)) && { date: String(r.date) }),
    ...(text(r.product, 40) && { product: text(r.product, 40) }), ...(photo && { photo }), ...(r.hidden === true && { hidden: true }),
  };
}

function drop(v: unknown): StoreFile['drop'] {
  if (!v) return null;
  const r = obj(v);
  const title = l10n(r.title, 60);
  const items = words(r.items, 30, 40);
  if (!title.uz) throw new Wrong('Kolleksiya: nomini yozing.');
  if (!Number.isFinite(Date.parse(String(r.at)))) throw new Wrong('Kolleksiya: ochilish kuni va soatini tanlang.');
  if (!items.length) throw new Wrong('Kolleksiya: kamida bitta mahsulot tanlang.');
  return { at: String(r.at).slice(0, 40), title: { uz: title.uz, ru: title.ru || title.uz }, items };
}

/** Everything the panel sends is rebuilt field by field: nothing else gets into the file. Throws `Wrong` with what has to be put right. */
export function clean(input: unknown, taken: { id: string; slug: string }[]): Omit<StoreFile, 'rev' | 'unused'> {
  const raw = obj(input);
  const items = arr(raw.items, 1000).map(item);
  const ids = new Set<string>();
  // An item may take the place of a store item, address and all; any other address has to be free.
  const slugs = new Map(taken.map((t) => [t.slug, t.id]));
  for (const p of items) {
    if (ids.has(p.id)) throw new Wrong(`${p.name.uz}: bu raqamli mahsulot allaqachon bor.`);
    ids.add(p.id);
    for (let n = 2, base = p.slug; slugs.has(p.slug) && slugs.get(p.slug) !== p.id; n++) p.slug = `${base}-${n}`;
    slugs.set(p.slug, p.id);
  }
  const order: StoreFile['order'] = {};
  for (const g of ALL_SECTIONS) { const list = words(obj(raw.order)[g], 1000, 40); if (list.length) order[g] = list; }
  const matches: StoreFile['matches'] = {};
  for (const [id, list] of Object.entries(obj(raw.matches)).slice(0, 2000)) { const m = words(list, 3, 40); if (/^[\w-]+$/.test(id) && m.length) matches[id] = m; }
  const docs: StoreFile['docs'] = {};
  for (const lang of ['uz', 'ru'] as Lang[]) for (const slug of DOC_SLUGS) { const d = obj(obj(raw.docs)[lang])[slug]; if (d) (docs[lang] ??= {})[slug] = doc(d, slug); }
  const settings = obj(raw.settings);
  return {
    items, trash: arr(raw.trash, 60).map((t) => ({ at: when(obj(t).at), item: item(obj(t).item) })), hidden: words(raw.hidden, 2000, 40), order,
    settings: { samples: settings.samples !== false, store: settings.store !== false }, site: site(raw.site), docs, drop: drop(raw.drop), matches, reviews: arr(raw.reviews, 300).map(review),
  };
}

/** Uploaded pictures a file refers to, and the folders of uploaded turns. */
export const pictures = (s: Pick<StoreFile, 'items' | 'trash' | 'reviews'>) => new Set([
  ...[...s.items, ...s.trash.map((t) => t.item)].flatMap((p) => [...[...p.images, ...(p.otherColours ?? [])].map((i) => i.src), p.spin?.base ?? '']), ...s.reviews.map((r) => r.photo?.src ?? ''),
].filter((src) => src.startsWith('/media/')));
