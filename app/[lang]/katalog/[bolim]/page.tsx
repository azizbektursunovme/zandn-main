import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { getProducts } from '@/lib/catalog';
import { DELIVERY, money } from '@/lib/config';
import { dict } from '@/lib/dict';
import { isForSale } from '@/lib/products';
import { ALL_SECTIONS, GROUPS, isSection } from '@/lib/sections';
import { breadcrumbs, pageMeta } from '@/lib/seo';
import { readStore } from '@/lib/store';
import type { Lang } from '@/lib/types';

type Props = { params: Promise<{ lang: Lang; bolim: string }> };

export const generateStaticParams = () => ALL_SECTIONS.map((bolim) => ({ bolim }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, bolim } = await params;
  await readStore();
  if (!isSection(bolim)) return {};
  const name = GROUPS[bolim][lang];
  // A shelf with samples only is for show: search engines get it once something on it is for sale.
  const index = (await getProducts()).some((p) => p.group === bolim && isForSale(p));
  const price = money(DELIVERY.price, lang).replace(/\u00a0/g, ' ');
  return lang === 'ru'
    ? pageMeta(lang, `/katalog/${bolim}`, `${name}: купить под заказ`, `${name} под заказ. Срок до Узбекистана 7–14 дней, доставка ${price}, от 1 000 000 сум бесплатно.`, { index })
    : pageMeta(lang, `/katalog/${bolim}`, `${name}: buyurtma asosida`, `${name}: buyurtma asosida, O‘zbekistonga 7–14 kunda keladi. Yetkazish ${price}, 1 000 000 so‘mdan bepul.`, { index });
}

export default async function SectionPage({ params }: Props) {
  const { lang, bolim } = await params;
  await readStore();
  if (!isSection(bolim)) notFound();
  const t = dict(lang);
  return <JsonLd data={breadcrumbs(lang, [[t.ui.home, '/'], [t.nav.catalog, '/katalog'], [GROUPS[bolim][lang], `/katalog/${bolim}`]])} />;
}
