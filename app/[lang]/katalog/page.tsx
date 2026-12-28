import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { dict } from '@/lib/dict';
import { getProducts } from '@/lib/catalog';
import { DELIVERY, money } from '@/lib/config';
import { breadcrumbs, onSale, pageMeta } from '@/lib/seo';
import { readStore } from '@/lib/store';
import type { Lang } from '@/lib/types';

type Props = { params: Promise<{ lang: Lang }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const what = onSale(lang, await getProducts());
  const price = money(DELIVERY.price, lang).replace(/\u00a0/g, ' ');
  return lang === 'ru'
    ? pageMeta(lang, '/katalog', 'Каталог мужской одежды', `${what} под заказ: приходят в Узбекистан за 7–14 дней, доставка ${price}, от 1 000 000 сум бесплатно.`)
    : pageMeta(lang, '/katalog', 'Erkaklar kiyimi katalogi', `${what} buyurtma asosida: O‘zbekistonga 7–14 kunda keladi, yetkazish ${price}, 1 000 000 so‘mdan bepul.`);
}

/** The shelves are drawn by the Stage in the layout. */
export default async function CatalogPage({ params }: Props) {
  const { lang } = await params;
  await readStore();
  const t = dict(lang);
  return <JsonLd data={breadcrumbs(lang, [[t.ui.home, '/'], [t.nav.catalog, '/katalog']])} />;
}
