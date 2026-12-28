import { CONTACT, DELIVERY, digits, PAYMENTS } from './config';
import { dicts } from './dict';
import { ALL_SECTIONS, GROUPS, SECTIONS } from './sections';
import type { GroupKey, L10n, Lang, SiteSettings } from './types';

/** Everything on the site that can be switched off in the panel: key, name, what goes away. */
export const SITE_PARTS = [
  ['obraz', 'Obraz yig‘ish', 'Kiyimlarni birga kiyib ko‘rish sahifasi va unga olib boradigan tugmalar'],
  ['goes', '«Bunga mos keladi»', 'Mahsulot ostidagi mos buyumlar'],
  ['spin', '360° aylantirish', 'Mahsulotni aylantirib ko‘rish'],
  ['loupe', 'Lupa', 'Matoni yaqindan ko‘rish tugmasi'],
  ['share', 'Do‘stga yuborish', 'Post yoki story uchun rasm tayyorlash'],
  ['tilt', 'Telefonni qiyshaytirish', 'Telefon qiyshayganda buyumning og‘ishi'],
  ['night', 'Kechki yorug‘lik', 'O‘chirilsa, devor doim kunduzgidek yoritiladi'],
  ['wish', 'Sevimlilar', 'Yurakcha tugmasi va saqlangan buyumlar'],
  ['search', 'Qidiruv', 'Yuqoridagi qidiruv tugmasi'],
  ['filter', 'Filtr', 'O‘lcham, rang va narx bo‘yicha saralash'],
  ['oneclick', 'Bir bosishda olish', 'Savatsiz tez so‘rov'],
  ['split', 'Bo‘lib to‘lash yozuvi', 'Narx ostidagi oylik to‘lov qatori'],
  ['delivery', '«Yetkazib berish» tugmasi', 'Buyurtmaga yetkazish iltimosini qo‘shish'],
  ['meter', 'Bepul yetkazish chizig‘i', 'Savatdagi «bepul yetkazishgacha yana» qatori'],
  ['holat', 'Buyurtmalarim', 'Xaridor yuborgan buyurtmalari sahifasi'],
  ['haqida', 'Biz haqimizda', 'Sahifa va menyudagi havolasi'],
  ['olcham', 'O‘lcham jadvali', 'O‘lcham topish sahifasi va havolalari'],
  ['xarita', 'Yetkazish xaritasi', 'Viloyatlar xaritasi'],
  ['reviews', 'Xaridorlar fikri', 'Fikrlar bloki. Fikr yozilmagan bo‘lsa, u baribir chiqmaydi'],
] as const;
export type PartKey = (typeof SITE_PARTS)[number][0];

/** Short texts that can be rewritten in the panel: the place in the dictionary and what it is. */
export const SITE_TEXTS = [
  ['stage.tagline', 'Bosh sahifadagi sarlavha'], ['stage.pick', 'Sarlavha ustidagi kichik yozuv'], ['stage.everything', 'Katalog sarlavhasi'],
  ['stage.made', 'Mahsulot nomi ostidagi yozuv'], ['ui.addLong', 'Savatga qo‘shish tugmasi'], ['ui.oneClick', 'Tez buyurtma tugmasi'], ['ui.soldOut', 'Tugagan mahsulot yozuvi'],
  ['stage.goes', 'Mos buyumlar sarlavhasi'], ['outfit.title', 'Obraz sahifasi sarlavhasi'], ['outfit.intro', 'Obraz sahifasi matni'],
  ['nav.catalog', 'Menyu: katalog'], ['nav.order', 'Menyu: buyurtma'], ['nav.about', 'Menyu: biz haqimizda'], ['nav.contact', 'Menyu: aloqa'],
  ['product.points.0', 'Mahsulot ostidagi va’da, 1'], ['product.points.1', 'Mahsulot ostidagi va’da, 2'], ['product.points.2', 'Mahsulot ostidagi va’da, 3'],
  ['cart.emptyText', 'Bo‘sh savat matni'], ['checkout.quickText', 'Tez buyurtma matni'], ['checkout.tgText', 'Telegramga yuborishdan oldingi matn'], ['footer.blurb', 'Sayt pastidagi matn'],
] as const;

export const NO_SETTINGS: SiteSettings = { off: [], sections: { order: [], off: [], names: {} }, contact: {}, delivery: {}, payOff: [], texts: {} };

/* What the code says, before the panel has changed anything. */
const BASE = structuredClone({ CONTACT, DELIVERY, PAYMENTS, GROUPS, dicts });
export const BASE_CONTACT = BASE.CONTACT;
export const BASE_DELIVERY = BASE.DELIVERY;
export const BASE_PAYMENTS = BASE.PAYMENTS;
export const BASE_NAMES = BASE.GROUPS;
export const baseText = (lang: Lang, path: string) => String(path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], BASE.dicts[lang]) ?? '');

const OFF = new Set<string>();
export const on = (part: PartKey) => !OFF.has(part);

/** The texts name the delivery terms in words: they follow the numbers set in the panel. */
export const filled = (s: string) => s.replaceAll(BASE.DELIVERY.leadDays, DELIVERY.leadDays)
  .replaceAll(BASE.CONTACT.phone, CONTACT.phone).replaceAll(BASE.CONTACT.phone2, CONTACT.phone2).replaceAll(`@${BASE.CONTACT.telegram}`, `@${CONTACT.telegram}`).replaceAll(`@${BASE.CONTACT.instagram}`, `@${CONTACT.instagram}`).replaceAll(BASE.CONTACT.email, CONTACT.email)
  .replace(/1 000 000(?= so‘mdan)/g, plain(DELIVERY.freeFrom)).replace(/от 1 000 000(?= сум)/g, `от ${plain(DELIVERY.freeFrom)}`).replace(/\b30 000(?= (so‘m|сум))/g, plain(DELIVERY.price));
const plain = (n: number) => digits(n).replace(/\u00a0/g, ' ');
export const deep = <T>(v: T, fn: (s: string) => string): T => (typeof v === 'string' ? fn(v)
  : Array.isArray(v) ? v.map((x) => deep(x, fn)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, fn)])) : v) as T;

let last: SiteSettings | null = null;

/**
 * Puts the settings of the panel over the ones in the code. They are the same for every visitor, so they live in the modules themselves:
 * on the server lib/store.ts calls this whenever it reads them, in the browser <Shop> does before it draws anything.
 */
export function applySite(s: SiteSettings) {
  if (s === last) return;
  last = s;
  OFF.clear();
  s.off.forEach((k) => OFF.add(k));

  const c = { ...BASE.CONTACT, ...s.contact };
  const tel = (v: string) => (v ? `tel:${v.replace(/[^\d+]/g, '')}` : '');
  Object.assign(CONTACT, c, { phoneHref: tel(c.phone), phone2Href: tel(c.phone2), telegramUrl: `https://t.me/${c.telegram}`, instagramUrl: `https://instagram.com/${c.instagram}` });
  Object.assign(DELIVERY, BASE.DELIVERY, s.delivery);
  const pay = BASE.PAYMENTS.filter((p) => !s.payOff.includes(p.key));
  PAYMENTS.splice(0, PAYMENTS.length, ...(pay.length ? pay : BASE.PAYMENTS));

  const known = s.sections.order.filter((g) => ALL_SECTIONS.includes(g));
  SECTIONS.splice(0, SECTIONS.length, ...[...known, ...ALL_SECTIONS.filter((g) => !known.includes(g))].filter((g) => !s.sections.off.includes(g)));
  for (const g of ALL_SECTIONS) GROUPS[g] = named(BASE.GROUPS[g], s.sections.names[g]);

  for (const lang of ['uz', 'ru'] as const) {
    const next = deep(BASE.dicts[lang], filled);
    for (const [path, text] of Object.entries(s.texts)) {
      const own = text?.[lang];
      if (!own || !SITE_TEXTS.some(([k]) => k === path)) continue;
      const keys = path.split('.');
      const end = keys.pop()!;
      (keys.reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], next) as Record<string, string>)[end] = own;
    }
    dicts[lang] = next;
  }
}
const named = (base: L10n, own?: Partial<L10n>): L10n => ({ uz: own?.uz || base.uz, ru: own?.ru || base.ru });

export const sectionName = (s: SiteSettings, g: GroupKey, lang: Lang = 'uz') => named(BASE.GROUPS[g], s.sections.names[g])[lang];
