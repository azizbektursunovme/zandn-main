import type { MetadataRoute } from 'next';
import { getDrop, getProducts } from '@/lib/catalog';
import { href } from '@/lib/config';
import { docSlugs } from '@/lib/pages';
import { isForSale } from '@/lib/products';
import { abs } from '@/lib/seo';
import { on } from '@/lib/site';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = (await getProducts()).filter(isForSale);
  const groups = [...new Set(products.map((p) => p.group))];
  const paths = ['/', '/katalog', ...(on('obraz') ? ['/obraz'] : []), ...((await getDrop()) ? ['/yangi'] : []), ...groups.map((g) => `/katalog/${g}`), ...products.map((p) => `/mahsulot/${p.slug}`), ...(await docSlugs()).map((s) => `/${s}`)];
  return paths.flatMap((path) => {
    const languages = { uz: abs(href('uz', path)), ru: abs(href('ru', path)), 'x-default': abs(href('uz', path)) };
    const images = products.find((p) => path.endsWith(p.slug))?.images.map((i) => abs(i.src));
    return (['uz', 'ru'] as const).map((l) => ({ url: languages[l], alternates: { languages }, ...(images && { images }) }));
  });
}
