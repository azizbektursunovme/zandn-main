import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { dict } from '@/lib/dict';
import { pageMeta } from '@/lib/seo';
import { on } from '@/lib/site';
import { readStore } from '@/lib/store';
import type { Lang } from '@/lib/types';

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  await readStore();
  return pageMeta(lang, '/sevimli', dict(lang).wish.title, dict(lang).wish.text, { index: false });
}

/** The saved items live in the browser; the Stage puts them on the shelves. */
export default async function WishlistPage() {
  await readStore();
  if (!on('wish')) notFound();
  return null;
}
