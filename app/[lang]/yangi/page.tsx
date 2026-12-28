import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Crumbs } from '@/components/Crumbs';
import { DropWall } from '@/components/show/Drop';
import { getDrop } from '@/lib/catalog';
import { dict } from '@/lib/dict';
import { pageMeta } from '@/lib/seo';
import type { Lang } from '@/lib/types';

type Props = { params: Promise<{ lang: Lang }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const drop = await getDrop();
  return drop ? pageMeta(lang, '/yangi', drop.title[lang], dict(lang).drop.dark) : { robots: { index: false } };
}

/** A collection with an opening time. Without one in data/store.json the page does not exist. */
export default async function DropPage({ params }: Props) {
  const { lang } = await params;
  const drop = await getDrop();
  if (!drop) notFound();
  return <div className="page page--show"><Crumbs lang={lang} items={[[dict(lang).ui.home, '/'], [drop.title[lang], '/yangi']]} /><DropWall drop={drop} /></div>;
}
