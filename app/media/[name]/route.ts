import { readPicture } from '@/lib/storage';

/** Pictures uploaded in the panel. A name never gets another picture, so every cache may keep it. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const body = await readPicture((await params).name);
  if (!body) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(body, { headers: { 'Content-Type': 'image/webp', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable', 'CDN-Cache-Control': 'public, max-age=31536000' } });
}
