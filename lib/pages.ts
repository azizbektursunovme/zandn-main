import 'server-only';
import { DOC_SLUGS, docsOf, type Doc } from '@/content/docs';
import { deep, filled, on, type PartKey } from './site';
import { readStore } from './store';
import type { Lang } from './types';

/** Text pages that can be switched off. */
const PART: Record<string, PartKey> = { haqida: 'haqida', 'olcham-jadvali': 'olcham' };

/** The text pages that are open now. */
export async function docSlugs() {
  await readStore();
  return DOC_SLUGS.filter((s) => !PART[s] || on(PART[s]));
}

/** A text page: as rewritten in the panel, or as the code has it. */
export async function getDoc(lang: Lang, slug: string): Promise<Doc | null> {
  if (!(await docSlugs()).includes(slug)) return null;
  const own = (await readStore()).docs[lang]?.[slug];
  return deep(own ?? docsOf(lang)[slug], filled);
}
