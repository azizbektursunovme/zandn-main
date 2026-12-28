import { revalidatePath, revalidateTag } from 'next/cache';
import { forPanel, takenBy } from '@/lib/catalog';
import { clean, pictures, Wrong } from '@/lib/clean';
import { guard } from '@/lib/session';
import { canWrite, Conflict, deletePictures, keepCopy, readFile, writeFile } from '@/lib/storage';
import { EMPTY, parse, TAG } from '@/lib/store';
import type { StoreFile } from '@/lib/types';

const answer = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const WEEK = 7 * 86_400_000;

/** Saves the whole file. `rev` is the version the panel started from: if somebody saved in between, nothing is overwritten. */
export async function PUT(request: Request) {
  const stop = await guard(request);
  if (stop) return stop;
  if (!canWrite) return answer({ error: 'Ma’lumotlar xotirasi hali ulanmagan.' }, 503);
  const body = (await request.json().catch(() => null)) as { rev?: number; store?: unknown } | null;
  if (!body?.store) return answer({ error: 'So‘rov to‘liq emas.' }, 400);

  try {
    const found = await readFile();
    const before = found ? parse(found.text) : EMPTY;
    if (before.rev !== body.rev) throw new Conflict();
    const next = clean(body.store, takenBy(await forPanel()));

    // A picture nothing shows any more stays for a week: the last step can still be taken back.
    const used = pictures(next);
    const now = Date.now();
    const waiting = new Map(before.unused.filter((u) => !used.has(u.src)).map((u) => [u.src, u.at]));
    for (const src of pictures(before)) if (!used.has(src) && !waiting.has(src)) waiting.set(src, new Date(now).toISOString());
    const [old, unused] = [[...waiting].filter(([, at]) => now - Date.parse(at) > WEEK), [...waiting].filter(([, at]) => now - Date.parse(at) <= WEEK)];

    const store: StoreFile = { rev: before.rev + 1, ...next, unused: unused.map(([src, at]) => ({ src, at })) };
    const text = JSON.stringify(store);
    // Read back the way the shop reads it, before the old version is gone.
    if (parse(text).items.length !== next.items.length) throw new Error('the new file does not read back whole');
    const day = new Date(now).toISOString().slice(0, 10);
    if (found && !found.text.includes(`"day":"${day}"`)) await keepCopy(found.text, day).catch((error) => console.error('Copy not kept:', error));
    await writeFile(text.replace('{', `{"day":"${day}",`), found?.mark ?? null);
    await deletePictures(old.map(([src]) => src.slice('/media/'.length))).catch((error) => console.error('Old pictures stay:', error));

    revalidateTag(TAG, { expire: 0 });
    revalidatePath('/', 'layout');
    return answer({ store });
  } catch (error) {
    if (error instanceof Wrong) return answer({ error: error.message }, 422);
    if (error instanceof Conflict) return answer({ error: 'Panel boshqa joyda ham ochiq va o‘sha yerda o‘zgartirilgan. Sahifani yangilang.', stale: true }, 409);
    console.error('Not saved:', error);
    return answer({ error: 'Saqlanmadi. Internetni tekshirib, yana urinib ko‘ring.' }, 502);
  }
}
