import { revalidatePath } from 'next/cache';
import { getDrop } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
let opened = 0;

/** The first visitor after the opening time brings the collection to every page; the pages would otherwise wait for their next refresh. */
export async function GET() {
  const drop = await getDrop();
  const open = !!drop && Date.now() >= drop.at;
  if (open && opened !== drop.at) { opened = drop.at; revalidatePath('/', 'layout'); }
  return Response.json({ open }, { headers: { 'Cache-Control': 'no-store' } });
}
