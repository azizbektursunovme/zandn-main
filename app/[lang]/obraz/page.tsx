import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Crumbs } from '@/components/Crumbs';
import { Outfit } from '@/components/show/Outfit';
import { dict } from '@/lib/dict';
import { pageMeta } from '@/lib/seo';
import { on } from '@/lib/site';
import { readStore } from '@/lib/store';
import type { Lang } from '@/lib/types';

type Props = { params: Promise<{ lang: Lang }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  await readStore();
  const t = dict(lang).outfit;
  return pageMeta(lang, '/obraz', t.title, t.description);
}

export default async function OutfitPage({ params }: Props) {
  const { lang } = await params;
  await readStore();
  if (!on('obraz')) notFound();
  const t = dict(lang);
  return <div className="page page--show"><Crumbs lang={lang} items={[[t.ui.home, '/'], [t.outfit.build, '/obraz']]} /><Outfit /></div>;
}
