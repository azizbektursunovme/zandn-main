import 'server-only';
import { BlobPreconditionFailedError, del, get, list, put } from '@vercel/blob';
import { promises as fs } from 'node:fs';
import path from 'node:path';

/**
 * Where the panel keeps its things: store.json and the uploaded pictures.
 * With BLOB_READ_WRITE_TOKEN (set by Vercel once a private Blob store is connected) that is the Blob store,
 * otherwise the folder DATA_DIR beside the site.
 */
const token = process.env.BLOB_READ_WRITE_TOKEN;
export const inCloud = !!token;
/** On Vercel the disk is thrown away with the server: without the store nothing may be saved. */
export const canWrite = inCloud || !process.env.VERCEL;

const DIR = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR ?? 'data');
const FILE = path.join(/* turbopackIgnore: true */ DIR, 'store.json');
const PICTURES = path.join(/* turbopackIgnore: true */ DIR, 'uploads');
const auth = { access: 'private', token } as const;

export class Conflict extends Error {}
/** Names given by lib/admin routes only: nothing else ever reaches the disk or the store. */
export const isPicture = (name: string) => /^[a-f0-9]{24}(\/\d\d)?\.webp$/.test(name);
/** A folder with the numbered pictures of one full turn. */
export const isTurn = (name: string) => /^[a-f0-9]{24}$/.test(name);

const missing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';

/** `mark` names the version that was read; it has to be handed back when writing. */
export async function readFile(): Promise<{ text: string; mark: string } | null> {
  if (inCloud) {
    const found = await get('store.json', { ...auth, useCache: false, abortSignal: AbortSignal.timeout(10_000) });
    return found?.stream ? { text: await new Response(found.stream).text(), mark: found.blob.etag } : null;
  }
  try {
    return { text: await fs.readFile(FILE, 'utf8'), mark: String((await fs.stat(FILE)).mtimeMs) };
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
}

export async function writeFile(text: string, mark: string | null) {
  if (!canWrite) throw new Error('no storage');
  if (inCloud) {
    try {
      await put('store.json', text, { ...auth, contentType: 'application/json', cacheControlMaxAge: 60, ...(mark ? { ifMatch: mark } : { allowOverwrite: false }) });
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError || (!mark && /already exists/i.test(String(error)))) throw new Conflict();
      throw error;
    }
    return;
  }
  const now = await fs.stat(FILE).then((s) => String(s.mtimeMs), () => null);
  if (now !== mark) throw new Conflict();
  await fs.mkdir(DIR, { recursive: true });
  // First beside it, then in one move: a crash in the middle leaves the old file whole.
  await fs.writeFile(`${FILE}.new`, text);
  await fs.rename(`${FILE}.new`, FILE);
}

/** One copy a day of what was there before the first change of that day. */
export async function keepCopy(text: string, day: string) {
  if (inCloud) { await put(`copies/${day}.json`, text, { ...auth, contentType: 'application/json', allowOverwrite: true, ttlDays: 60 }); return; }
  await fs.mkdir(path.join(/* turbopackIgnore: true */ DIR, 'copies'), { recursive: true });
  await fs.writeFile(path.join(/* turbopackIgnore: true */ DIR, 'copies', `${day}.json`), text);
}

export async function savePicture(name: string, bytes: Buffer) {
  if (!canWrite || !isPicture(name)) throw new Error('no storage');
  // Sent a second time after a lost answer, a frame of a turn is the same frame.
  if (inCloud) { await put(`uploads/${name}`, bytes, { ...auth, contentType: 'image/webp', allowOverwrite: name.includes('/') }); return; }
  const file = path.join(/* turbopackIgnore: true */ PICTURES, name);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, bytes);
}

export async function readPicture(name: string): Promise<BodyInit | null> {
  if (!isPicture(name)) return null;
  if (inCloud) return (await get(`uploads/${name}`, auth))?.stream ?? null;
  try {
    return new Uint8Array(await fs.readFile(path.join(/* turbopackIgnore: true */ PICTURES, name)));
  } catch (error) {
    if (missing(error)) return null;
    throw error;
  }
}

export async function deletePictures(names: string[]) {
  const [files, turns] = [names.filter(isPicture), names.filter(isTurn)];
  if (inCloud) {
    const frames = (await Promise.all(turns.map((n) => list({ prefix: `uploads/${n}/`, token })))).flatMap((r) => r.blobs.map((b) => b.pathname));
    const all = [...files.map((n) => `uploads/${n}`), ...frames];
    if (all.length) await del(all, { token });
    return;
  }
  await Promise.all([...files, ...turns].map((n) => fs.rm(path.join(/* turbopackIgnore: true */ PICTURES, n), { force: true, recursive: isTurn(n) })));
}
