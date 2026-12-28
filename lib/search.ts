import { GROUPS } from './sections';
import type { Product } from './types';

const fold = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/['’‘ʻ`]/g, '').replace(/[^a-zа-я0-9]+/g, ' ').trim();

/** Every typed word has to start a word of the product: its name, section, colour or SKU, in either language. */
export function searchProducts(products: Product[], query: string) {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return products;
  return products.filter((p) => {
    const g = GROUPS[p.group];
    const hay = ` ${fold([p.name.uz, p.name.ru, g.uz, g.ru, p.sku, ...p.colours.flatMap((c) => [c.name.uz, c.name.ru])].join(' '))}`;
    return words.every((w) => hay.includes(` ${w}`));
  });
}
