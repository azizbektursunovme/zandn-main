import type { Metadata } from 'next';
import { Checkout } from '@/components/Checkout';
import { dict } from '@/lib/dict';
import { pageMeta } from '@/lib/seo';
import { readStore } from '@/lib/store';
import type { Lang } from '@/lib/types';

type Props = { params: Promise<{ lang: Lang }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  await readStore();
  const c = dict(lang).checkout;
  return pageMeta(lang, '/buyurtma', `${c.title} ${c.accent}`, dict(lang).footer.blurb, { index: false });
}

export default function CheckoutPage() {
  return <div className="page"><Checkout /></div>;
}
