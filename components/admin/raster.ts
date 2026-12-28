import type { Raster } from '@/lib/cutout';

/** Pictures in the panel's browser: reading any kind of file, writing WebP, taking backgrounds off in workers. */

export const surface = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const pen = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
export const read = (c: HTMLCanvasElement): Raster => ({ data: pen(c).getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height });
export const paint = (r: Raster) => { const c = surface(r.w, r.h); pen(c).putImageData(new ImageData(r.data as Uint8ClampedArray<ArrayBuffer>, r.w, r.h), 0, 0); return c; };

export const extension = (name: string) => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? '';

type Drawable = { it: CanvasImageSource; w: number; h: number; close: () => void };

/** What the browser itself cannot open (an iPhone photo, a scan, a drawing) is read by code that loads only when it is needed. */
async function open(file: Blob): Promise<Drawable> {
  try {
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' });
    return { it: b, w: b.width, h: b.height, close: () => b.close() };
  } catch { /* the other ways follow */ }
  const kind = file.type || extension((file as File).name ?? '');
  if (/svg/.test(kind)) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = 1500 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1);
    return { it: img, w: (img.naturalWidth || 1) * scale, h: (img.naturalHeight || 1) * scale, close: () => URL.revokeObjectURL(url) };
  }
  if (/tiff?/.test(kind)) {
    const { TIFFLoader } = await import('three/examples/jsm/loaders/TIFFLoader.js');
    const t = new TIFFLoader().parse(await file.arrayBuffer()) as { width: number; height: number; data: Uint8Array };
    return { it: paint({ data: new Uint8ClampedArray(t.data), w: t.width, h: t.height }), w: t.width, h: t.height, close: () => {} };
  }
  const { heicTo } = await import('heic-to');
  const b = await heicTo({ blob: file, type: 'bitmap' });
  return { it: b, w: b.width, h: b.height, close: () => b.close() };
}

/** A picture file on a canvas no larger than `side`. */
export async function drawn(file: Blob, side: number): Promise<HTMLCanvasElement> {
  let src: Drawable;
  try { src = await open(file); } catch { throw new Error('Bu suratni ochib bo‘lmadi. Uni JPG yoki PNG qilib saqlab, qaytadan tanlang.'); }
  const scale = Math.min(1, side / Math.max(src.w, src.h));
  const c = surface(src.w * scale, src.h * scale);
  const ctx = pen(c);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src.it, 0, 0, c.width, c.height);
  src.close();
  return c;
}
/** Reads a picture file at a size the shelf needs. */
export const readPhoto = async (file: Blob, side = 1500): Promise<Raster> => read(await drawn(file, side));

/** WebP where the browser can write it (Safari gives PNG), small enough for one request. */
export async function toBlob(c: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob | null>((done) => c.toBlob(done, 'image/webp', 0.92));
  if (!blob) throw new Error('Surat tayyor bo‘lmadi.');
  if (blob.size < 4_200_000) return blob;
  const less = surface(c.width * 0.8, c.height * 0.8);
  pen(less).drawImage(c, 0, 0, less.width, less.height);
  return toBlob(less);
}

export type Cut = Raster & { found: boolean };
const NOT_CUT = 'Fonni ajratib bo‘lmadi. Asboblar bilan qo‘lda tozalang.';

/** Takes the background off many pictures at once. `turn`: frames of one turning thing, where a flat blue or green background is keyed out. */
export function cutters(count: number) {
  type Job = { img: Raster; area?: Uint8Array; turn?: boolean; done: (c: Cut) => void; fail: (e: Error) => void };
  const waiting: Job[] = [];
  let ended = false;
  const idle = Array.from({ length: count }, () => new Worker(new URL('../../lib/cutout.worker.ts', import.meta.url), { type: 'module' }));
  const all = [...idle];
  const next = () => {
    while (idle.length && waiting.length) {
      const [worker, job] = [idle.pop()!, waiting.shift()!];
      worker.onmessage = (e) => { idle.push(worker); job.done(e.data); next(); };
      worker.onerror = () => { idle.push(worker); job.fail(new Error(NOT_CUT)); next(); };
      worker.postMessage({ data: job.img.data, w: job.img.w, h: job.img.h, area: job.area, turn: job.turn });
    }
  };
  return {
    run: (img: Raster, more?: { area?: Uint8Array; turn?: boolean }) => new Promise<Cut>((done, fail) => { if (ended) { fail(new Error(NOT_CUT)); return; } waiting.push({ img, ...more, done, fail }); next(); }),
    end: () => { ended = true; all.forEach((w) => w.terminate()); },
  };
}
export async function cut(img: Raster, area?: Uint8Array): Promise<Cut> {
  const one = cutters(1);
  try { return await one.run(img, { area }); } finally { one.end(); }
}
