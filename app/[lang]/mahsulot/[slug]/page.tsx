import type { Metadata } from 'next';
import fs from 'node:fs';
import path from 'node:path';
import { notFound } from 'next/navigation';
import { Details } from '@/components/Details';
import { JsonLd } from '@/components/JsonLd';
import { Voices } from '@/components/Voices';
import { getProduct, getProducts, getReviews } from '@/lib/catalog';
import { money } from '@/lib/config';
import { dict } from '@/lib/dict';
import { isForSale } from '@/lib/products';
import { GROUPS } from '@/lib/sections';
import { breadcrumbs, pageMeta, productLd } from '@/lib/seo';
import type { Lang } from '@/lib/types';

type Props = { params: Promise<{ lang: Lang; slug: string }> };

export const generateStaticParams = async () => (await getProducts()).map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = await getProduct(slug);
  if (!p) return {};
  const at = `/mahsulot/${p.slug}`;
  if (!isForSale(p)) return pageMeta(lang, at, `${p.name[lang]}: ${dict(lang).stage.sample.toLowerCase()}`, dict(lang).stage.sampleText, { index: false });
  const price = money(p.price, lang).replace(/\u00a0/g, ' ');
  const og = fs.existsSync(path.join(process.cwd(), 'public/og', `${p.id}.jpg`)) ? p.id : 'home';
  return pageMeta(lang, at, `${p.name[lang]}, ${price}`, lang === 'ru'
    ? `${p.name.ru} за ${price}. ${p.sizes.length ? `Размеры ${p.sizes.join(', ')}. ` : ''}Под заказ, в Узбекистан за 7–14 дней, вернуть можно в течение 14 дней.`
    : `${p.name.uz}, ${price}. ${p.sizes.length ? `O‘lchamlar: ${p.sizes.join(', ')}. ` : ''}Buyurtma asosida, O‘zbekistonga 7–14 kunda keladi, 14 kun ichida qaytarish mumkin.`, { og });
}

/** The close-up is drawn by the Stage in the layout; this is what follows below it. */
export default async function ProductPage({ params }: Props) {
  const { lang, slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  const t = dict(lang);
  return (
    <>
      <Details lang={lang} product={p} />
      <Voices lang={lang} reviews={await getReviews(p.id)} />
      <JsonLd data={breadcrumbs(lang, [[t.ui.home, '/'], [t.nav.catalog, '/katalog'], [GROUPS[p.group][lang], `/katalog/${p.group}`], [p.name[lang], `/mahsulot/${p.slug}`]])} />
      {isForSale(p) && <JsonLd data={productLd(lang, p)} />}
    </>
  );
}
