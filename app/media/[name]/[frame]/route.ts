import { readPicture } from '@/lib/storage';

/** One numbered picture of a full turn uploaded in the panel. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string; frame: string }> }) {
  const { name, frame } = await params;
  const body = await readPicture(`${name}/${frame}`);
  if (!body) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(body, { headers: { 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable', 'CDN-Cache-Control': 'public, max-age=31536000' } });
}
