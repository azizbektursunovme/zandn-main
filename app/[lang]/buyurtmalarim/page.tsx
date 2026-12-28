import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Orders } from '@/components/Orders';
import { dict } from '@/lib/dict';
import { pageMeta } from '@/lib/seo';
import { on } from '@/lib/site';
import { readStore } from '@/lib/store';
import type { Lang } from '@/lib/types';

type Props = { params: Promise<{ lang: Lang }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  await readStore();
  const t = dict(lang).orders;
  return pageMeta(lang, '/buyurtmalarim', t.title, t.text, { index: false });
}

/** The list lives in the browser of the buyer. */
export default async function OrdersPage() {
  await readStore();
  if (!on('holat')) notFound();
  return <div className="page"><Orders /></div>;
}
