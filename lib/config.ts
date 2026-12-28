import type { L10n, Lang } from './types';

/** Origin of the running store: the source of products, prices and stock. */
export const STORE_ORIGIN = process.env.STORE_ORIGIN ?? 'https://zandn.uz';
/** Public address of this site, used in canonical links, sitemap and Open Graph; on Vercel the project's own address, or its domain once one is connected. */
const VERCEL = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? (VERCEL ? `https://${VERCEL}` : 'https://zandn.uz')).replace(/\/$/, '');

export const CONTACT = {
  phone: '+998 77 079 99 99',
  phoneHref: 'tel:+998770799999',
  phone2: '+998 77 222 22 78',
  phone2Href: 'tel:+998772222278',
  telegram: 'ZndN_Uz',
  telegramUrl: 'https://t.me/ZndN_Uz',
  instagram: 'zandn.uz',
  instagramUrl: 'https://instagram.com/zandn.uz',
  email: 'ZufarandNoza@gmail.com',
};

/** Delivery terms as published on zandn.uz/yetkazish and /aloqa. */
export const DELIVERY = { price: 30_000, freeFrom: 1_000_000, leadDays: '7–14' };

export type Region = { key: string; name: L10n; days: string };

export const REGIONS: Region[] = [
  { key: 'toshkent-shahri', name: { uz: 'Toshkent shahri', ru: 'Ташкент' }, days: '1–2' },
  { key: 'toshkent-viloyati', name: { uz: 'Toshkent viloyati', ru: 'Ташкентская область' }, days: '2–4' },
  { key: 'andijon', name: { uz: 'Andijon', ru: 'Андижан' }, days: '2–4' },
  { key: 'buxoro', name: { uz: 'Buxoro', ru: 'Бухара' }, days: '2–4' },
  { key: 'fargona', name: { uz: 'Farg‘ona', ru: 'Фергана' }, days: '2–4' },
  { key: 'jizzax', name: { uz: 'Jizzax', ru: 'Джизак' }, days: '2–4' },
  { key: 'xorazm', name: { uz: 'Xorazm', ru: 'Хорезм' }, days: '2–4' },
  { key: 'namangan', name: { uz: 'Namangan', ru: 'Наманган' }, days: '2–4' },
  { key: 'navoiy', name: { uz: 'Navoiy', ru: 'Навои' }, days: '2–4' },
  { key: 'qashqadaryo', name: { uz: 'Qashqadaryo', ru: 'Кашкадарья' }, days: '2–4' },
  { key: 'qoraqalpogiston', name: { uz: 'Qoraqalpog‘iston', ru: 'Каракалпакстан' }, days: '2–4' },
  { key: 'samarqand', name: { uz: 'Samarqand', ru: 'Самарканд' }, days: '2–4' },
  { key: 'sirdaryo', name: { uz: 'Sirdaryo', ru: 'Сырдарья' }, days: '2–4' },
  { key: 'surxondaryo', name: { uz: 'Surxondaryo', ru: 'Сурхандарья' }, days: '2–4' },
];

export type Payment = { key: string; name: L10n; note: L10n; months?: number; markup?: number };

/** Payment methods as published on zandn.uz/yetkazish. */
export const PAYMENTS: Payment[] = [
  { key: 'payme', name: { uz: 'Payme', ru: 'Payme' }, note: { uz: 'Onlayn to‘lov', ru: 'Онлайн-оплата' } },
  { key: 'click', name: { uz: 'Click', ru: 'Click' }, note: { uz: 'Onlayn to‘lov', ru: 'Онлайн-оплата' } },
  { key: 'naqd', name: { uz: 'Naqd', ru: 'Наличные' }, note: { uz: 'Mavjud hududlarda, qabul qilganda', ru: 'При получении, в доступных регионах' } },
  { key: 'bolib-3', name: { uz: 'Bo‘lib to‘lash, 3 oy', ru: 'Рассрочка, 3 мес.' }, note: { uz: 'Ustama 10%', ru: 'Наценка 10%' }, months: 3, markup: 0.1 },
  { key: 'bolib-6', name: { uz: 'Bo‘lib to‘lash, 6 oy', ru: 'Рассрочка, 6 мес.' }, note: { uz: 'Ustama 20%', ru: 'Наценка 20%' }, months: 6, markup: 0.2 },
  { key: 'bolib-12', name: { uz: 'Bo‘lib to‘lash, 12 oy', ru: 'Рассрочка, 12 мес.' }, note: { uz: 'Ustama 35%', ru: 'Наценка 35%' }, months: 12, markup: 0.35 },
];

/** Same rounding as the current store: the monthly part goes up to the next 1 000 so'm. */
export function instalment(goods: number, months: number, markup: number) {
  const total = Math.round(goods * (1 + markup));
  return { total, monthly: Math.ceil(total / months / 1000) * 1000 };
}

export const digits = (value: number) => String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
export const money = (value: number, lang: Lang) => `${digits(value)}\u00a0${lang === 'ru' ? 'сум' : 'so‘m'}`;
/** Keeps "1 000 000" of a written text on one line. */
export const glue = (text: string) => text.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0');

/** Uzbek lives at the root, Russian under /ru. */
export const href = (lang: Lang, path = '/') => (lang === 'uz' ? path : `/ru${path.replace(/^\/(?=$|[#?])/, '')}`);
