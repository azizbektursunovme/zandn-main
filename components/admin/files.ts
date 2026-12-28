import { extension } from './raster';

const PICTURE = /^(jpe?g|jfif|png|webp|avif|gif|bmp|ico|svg|hei[cf]|tiff?)$/;
const VIDEO = /^(mp4|m4v|mov|webm|mkv|ogv)$/;
/** The first one that is found is opened; the rest of the list are its parts. */
const MODEL = ['glb', 'gltf', 'fbx', 'usdz', 'usd', 'usda', 'usdc', 'dae', '3mf', 'obj', '3ds', 'ply', 'stl'];
const PART = /^(bin|mtl|ktx2|tga|dds)$/;

/** What a turn is made from. */
export type TurnFile = { kind: 'model'; main: File; files: File[] } | { kind: 'video' | 'gif'; main: File } | { kind: 'pictures'; files: File[] };
export type Sorted = { turn?: TurnFile; pictures: File[]; unknown: string[] };

/** Photos taken around a thing follow each other by name; ordinary ones stay as they were chosen. */
export const byName = (a: File, b: File) => a.name.localeCompare(b.name, 'en', { numeric: true });

async function unpack(zip: File): Promise<File[]> {
  const { unzipSync } = await import('three/examples/jsm/libs/fflate.module.js');
  let size = 0;
  const inside = unzipSync(new Uint8Array(await zip.arrayBuffer()), {
    filter: (f) => { if (/(^|\/)(__MACOSX|\.)/.test(f.name) || f.name.endsWith('/')) return false; size += f.originalSize; if (size > 600e6) throw new Error('big'); return true; },
  });
  return Object.entries(inside).map(([path, bytes]) => new File([bytes as Uint8Array<ArrayBuffer>], path.split('/').pop()!));
}

/** Looks through what was chosen or dropped, archives included, and says what can be made of it. */
export async function sortFiles(chosen: Iterable<File>): Promise<Sorted> {
  const files: File[] = [];
  const unknown: string[] = [];
  for (const f of chosen) {
    if (extension(f.name) !== 'zip') { files.push(f); continue; }
    try { files.push(...await unpack(f)); } catch { unknown.push(f.name); }
  }
  const ext = (f: File) => extension(f.name);
  const pictures = files.filter((f) => PICTURE.test(ext(f)) || (!ext(f) && f.type.startsWith('image/')) || (f.type.startsWith('image/') && !MODEL.includes(ext(f)) && !PART.test(ext(f))));
  const main = MODEL.map((m) => files.filter((f) => ext(f) === m).sort((a, b) => b.size - a.size)[0]).find(Boolean);
  if (main) return { turn: { kind: 'model', main, files }, pictures: [], unknown };
  const video = files.find((f) => VIDEO.test(ext(f)) || f.type.startsWith('video/'));
  if (video) return { turn: { kind: 'video', main: video }, pictures: [], unknown };
  unknown.push(...files.filter((f) => !pictures.includes(f)).map((f) => f.name));
  if (pictures.length === 1 && /gif$/.test(pictures[0].type || ext(pictures[0])) && (await gifLength(pictures[0])) >= 8) return { turn: { kind: 'gif', main: pictures[0] }, pictures: [], unknown };
  return { pictures, unknown };
}

type Decoder = { tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null }; completed: Promise<void>; decode: (o: { frameIndex: number }) => Promise<{ image: VideoFrame }>; close: () => void };
export async function openGif(file: File): Promise<{ count: number; frame: (i: number) => Promise<VideoFrame>; close: () => void } | null> {
  const Reader = (window as unknown as { ImageDecoder?: new (o: { data: ArrayBuffer; type: string }) => Decoder }).ImageDecoder;
  if (!Reader) return null;
  const d = new Reader({ data: await file.arrayBuffer(), type: 'image/gif' });
  await Promise.all([d.completed, d.tracks.ready]);
  return { count: d.tracks.selectedTrack?.frameCount ?? 1, frame: async (i) => (await d.decode({ frameIndex: i })).image, close: () => d.close() };
}
async function gifLength(file: File) {
  try { const g = await openGif(file); const n = g?.count ?? 1; g?.close(); return n; } catch { return 1; }
}
