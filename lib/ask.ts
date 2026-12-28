import { CONTACT, SITE_URL } from './config';
import type { Lang, Product } from './types';

/** Opens Telegram with a finished text for the operator. The buyer sends it. */
export const telegram = (text: string) => `${CONTACT.telegramUrl}?text=${encodeURIComponent(text)}`;

const link = (lang: Lang, p: Product) => `${SITE_URL}${lang === 'ru' ? '/ru' : ''}/mahsulot/${p.slug}`;

/** "Tell me when it is here": for a sold-out item, or for something like a sample. */
export function notifyText(lang: Lang, p: Product, size: string | null) {
  const sample = p.source === 'sample';
  return (lang === 'ru'
    ? [sample ? `Здравствуйте! Сообщите мне, когда появится похожая вещь: ${p.name.ru}.` : `Здравствуйте! Сообщите мне, когда снова появится: ${p.name.ru} (${p.sku}).`, size && `Мой размер: ${size}.`, link(lang, p)]
    : [sample ? `Assalomu alaykum! Shunga o‘xshash buyum kelganda xabar bering: ${p.name.uz}.` : `Assalomu alaykum! Qayta kelganda xabar bering: ${p.name.uz} (${p.sku}).`, size && `O‘lchamim: ${size}.`, link(lang, p)]
  ).filter(Boolean).join('\n');
}
