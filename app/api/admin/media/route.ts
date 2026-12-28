import { randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { guard } from '@/lib/session';
import { canWrite, savePicture } from '@/lib/storage';

const MAX = 4_400_000;
const answer = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/**
 * Takes one picture, draws it anew as WebP (so nothing but the picture is kept) and gives it a name nobody can guess.
 * With ?turn=<24 hex digits>&n=<00–71> it is one frame of a full turn and lies in that folder under its number.
 */
export async function POST(request: Request) {
  const stop = await guard(request);
  if (stop) return stop;
  if (!canWrite) return answer({ error: 'Suratlar xotirasi hali ulanmagan.' }, 503);
  const query = new URL(request.url).searchParams;
  const [turn, n] = [query.get('turn'), query.get('n') ?? ''];
  if (turn !== null && !(/^[a-f0-9]{24}$/.test(turn) && /^[0-7]\d$/.test(n) && Number(n) < 72)) return answer({ error: 'So‘rov to‘liq emas.' }, 400);
  const side = turn ? 1100 : 1700;
  const bytes = Buffer.from(await request.arrayBuffer());
  if (!bytes.length || bytes.length > MAX) return answer({ error: 'Surat juda katta.' }, 413);
  let out;
  try {
    out = await sharp(bytes, { limitInputPixels: 40_000_000 }).rotate().resize({ width: side, height: side, fit: 'inside', withoutEnlargement: true }).webp(turn ? { quality: 80, alphaQuality: 88 } : { quality: 88, alphaQuality: 95 }).toBuffer({ resolveWithObject: true });
  } catch {
    return answer({ error: 'Bu faylni surat sifatida o‘qib bo‘lmadi.' }, 415);
  }
  const name = turn ? `${turn}/${n}.webp` : `${randomBytes(12).toString('hex')}.webp`;
  try {
    await savePicture(name, out.data);
  } catch (error) {
    console.error('Picture not saved:', error);
    return answer({ error: 'Surat saqlanmadi. Yana urinib ko‘ring.' }, 502);
  }
  return answer({ src: `/media/${name}`, w: out.info.width, h: out.info.height, kind: 'studio' });
}
