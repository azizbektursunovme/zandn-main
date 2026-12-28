import { bounds, isCut } from '@/lib/cutout';
import type { ProductImage, Spin } from '@/lib/types';
import { openGif, type TurnFile } from './files';
import { cutters, drawn, paint, pen, read, surface, toBlob } from './raster';
import { ask, upload } from './state';

/** Something that can be turned: a 3D model, or frames of a video or of photos taken around the thing. `at` counts frames from the front. */
export type Turn = {
  count: number;
  /** Any angle is possible, not only that of a frame. */
  smooth: boolean;
  /** What it looks like now, for the window. */
  look: (at: number) => HTMLCanvasElement;
  /** A frame of its own canvas, drawn large. All frames show the same field of view. */
  frame: (at: number, side: number) => Promise<HTMLCanvasElement>;
  close: () => void;
};
export type FrameTurn = Turn & {
  /** Seconds of the video, if it is one. */ length: number;
  /** Takes the frames anew from a part of the video. */ range: (from: number, to: number, onStep: Step) => Promise<void>;
  /** With the background or without it. */ bare: (on: boolean) => void;
  /** How many frames kept their background because nothing stood out from it. */ missed: () => number;
};
type Step = (done: number, all: number, what: 'read' | 'cut') => void;

const SIDE = 900;
const LARGE = 1500;
const round = (i: number, n: number) => ((Math.round(i) % n) + n) % n;

async function openVideo(file: File) {
  const v = document.createElement('video');
  const url = URL.createObjectURL(file);
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: url });
  const event = (name: string, ms: number) => new Promise<void>((done, fail) => {
    const timer = setTimeout(() => fail(new Error(name)), ms);
    v.addEventListener(name, () => { clearTimeout(timer); done(); }, { once: true });
    v.addEventListener('error', () => { clearTimeout(timer); fail(new Error('error')); }, { once: true });
  });
  const seek = async (t: number) => { if (Math.abs(v.currentTime - t) < 0.0005 && v.readyState >= 2) return; const there = event('seeked', 15_000); v.currentTime = t; await there; };
  try {
    await event('loadeddata', 30_000);
    // Safari shows no frame of a video that never played; a recording made in a browser does not know its own length.
    await v.play().then(() => v.pause(), () => {});
    if (!Number.isFinite(v.duration)) { await seek(1e7).catch(() => {}); }
    if (!v.videoWidth || !Number.isFinite(v.duration)) throw new Error('no picture');
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('Bu videoni brauzer ocholmadi. Uni MP4 (H.264) qilib saqlab, qaytadan tanlang.');
  }
  return {
    length: v.duration,
    grab: async (t: number, side: number) => {
      await seek(Math.min(t, v.duration - 0.03));
      const scale = Math.min(1, side / Math.max(v.videoWidth, v.videoHeight));
      const c = surface(v.videoWidth * scale, v.videoHeight * scale);
      pen(c).drawImage(v, 0, 0, c.width, c.height);
      return c;
    },
    close: () => { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); },
  };
}

/** Frames of a video, of a moving GIF, or photos in the order of their names. */
export async function openFrames(file: Exclude<TurnFile, { kind: 'model' }>, onStep: Step): Promise<FrameTurn> {
  let count = 36, length = 0;
  let grab: (i: number, side: number) => Promise<HTMLCanvasElement>;
  let shut = () => {};
  let part = [0, 0];
  if (file.kind === 'video') {
    const v = await openVideo(file.main);
    length = v.length;
    part = [0, length];
    // The last frame is the first one again.
    grab = (i, side) => v.grab(part[0] + ((part[1] - part[0]) * i) / count, side);
    shut = v.close;
  } else if ('main' in file) {
    const g = await openGif(file.main);
    if (!g) throw new Error('Bu GIF’ni brauzer kadrlarga bo‘lolmadi. Uni MP4 qilib yuklang.');
    count = Math.min(36, g.count);
    grab = async (i, side) => {
      const f = await g.frame(Math.floor((i * g.count) / count));
      const scale = Math.min(1, side / Math.max(f.displayWidth, f.displayHeight));
      const c = surface(f.displayWidth * scale, f.displayHeight * scale);
      pen(c).drawImage(f, 0, 0, c.width, c.height);
      f.close();
      return c;
    };
    shut = g.close;
  } else {
    count = Math.min(72, file.files.length);
    grab = (i, side) => drawn(file.files[Math.floor((i * file.files.length) / count)], side);
  }

  const crew = cutters(Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)));
  let raw: HTMLCanvasElement[] = [];
  let clean: (HTMLCanvasElement | null)[] = [];
  let without = true, closed = false, failed = 0, run = 0;

  const collect = async (step: Step) => {
    const mine = ++run;
    const stale = () => closed || mine !== run;
    const list: HTMLCanvasElement[] = [];
    for (let i = 0; i < count; i++) {
      let c = await grab(i, SIDE);
      if (stale()) return;
      const [w, h] = list.length ? [list[0].width, list[0].height] : [c.width, c.height];
      if (c.width !== w || c.height !== h) {
        const same = surface(w, h);
        const scale = Math.min(w / c.width, h / c.height);
        pen(same).drawImage(c, (w - c.width * scale) / 2, (h - c.height * scale) / 2, c.width * scale, c.height * scale);
        c = same;
      }
      list.push(c);
      step(i + 1, count, 'read');
    }
    raw = list;
    clean = Array(count).fill(null);
    let done = 0, bad = 0;
    await Promise.all(raw.map(async (c, i) => {
      const img = read(c);
      const out = isCut(img) ? { ...img, found: true } : await crew.run(img, { turn: true }).catch(() => ({ ...img, found: false }));
      if (stale()) return;
      if (out.found) clean[i] = paint(out); else bad++;
      step(++done, count, 'cut');
    }));
    if (stale()) return;
    failed = bad;
    // A frame that could not be cut would flash up with its whole background: its neighbour stands in.
    if (bad < count) for (let i = 0; i < count; i++) for (let d = 1; !clean[i] && d < count; d++) clean[i] = clean[(i + d) % count] ?? clean[(i - d + count) % count];
  };
  const best = (at: number) => { const i = round(at, count); return (without && clean[i]) || raw[i]; };

  try { await collect(onStep); } catch (error) { crew.end(); shut(); throw error; }
  return {
    count, length, smooth: false, missed: () => failed,
    look: best,
    frame: async (at, side) => {
      const i = round(at, count);
      if (side > SIDE) {
        // The front stands on the shelf for all to see: it is taken once more, as large as the file has it.
        const c = await grab(i, side);
        if (c.width > raw[i].width && Math.abs(c.width / c.height - raw[i].width / raw[i].height) < 0.01) {
          if (!without) return c;
          const img = read(c);
          const out = isCut(img) ? { ...img, found: true } : await crew.run(img, { turn: true }).catch(() => ({ ...img, found: false }));
          if (out.found) return paint(out);
        }
      }
      const from = best(at);
      const c = surface(from.width, from.height);
      pen(c).drawImage(from, 0, 0);
      return c;
    },
    range: async (from, to, step) => { part = [from, to]; await collect(step); },
    bare: (on) => { without = on; },
    close: () => { closed = true; crew.end(); shut(); raw = []; clean = []; },
  };
}

const brighter = (c: HTMLCanvasElement, light: number) => {
  if (light === 100) return c;
  const r = read(c);
  for (let i = 0; i < r.data.length; i += 4) for (let k = 0; k < 3; k++) r.data[i + k] = (r.data[i + k] * light) / 100;
  return paint(r);
};
const crop = (c: HTMLCanvasElement, x: number, y: number, w: number, h: number) => { const out = surface(w, h); pen(out).drawImage(c, -x, -y); return out; };

/** The front alone, without room around it. */
export async function face(turn: Turn, front: number, light = 100) {
  const c = brighter(await turn.frame(front, LARGE), light);
  const b = bounds(read(c));
  if (!b) throw new Error('Surat bo‘sh chiqdi.');
  return { c: crop(c, b.x, b.y, b.w, b.h), part: { x: b.x / c.width, y: b.y / c.height, w: b.w / c.width, h: b.h / c.height } };
}

/** Draws the full turn, uploads it, and says how it lies over the still picture of the front. */
export async function build(turn: Turn, { front, back, light }: { front: number; back: boolean; light: number }, onStep: (share: number) => void, alive: () => boolean): Promise<{ still: ProductImage; spin: Spin } | null> {
  const n = turn.count;
  const frames: HTMLCanvasElement[] = [];
  let [x0, y0, x1, y1] = [1e9, 1e9, 0, 0];
  for (let i = 0; i < n; i++) {
    const c = brighter(await turn.frame(front + (back ? -i : i), SIDE), light);
    const b = bounds(read(c));
    if (b) [x0, y0, x1, y1] = [Math.min(x0, b.x), Math.min(y0, b.y), Math.max(x1, b.x + b.w), Math.max(y1, b.y + b.h)];
    frames.push(c);
    onStep(((i + 1) / n) * 0.35);
    await new Promise((r) => setTimeout(r));
    if (!alive()) return null;
  }
  if (x1 <= x0) throw new Error('Kadrlar bo‘sh chiqdi.');
  const { width: W, height: H } = frames[0];
  [x0, y0, x1, y1] = [Math.max(0, x0 - 2), Math.max(0, y0 - 2), Math.min(W, x1 + 2), Math.min(H, y1 + 2)];
  const { c: large, part } = await face(turn, front, light);
  const still = await upload(await toBlob(large));

  const id = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
  let next = 0, sent = 0, size = { w: 0, h: 0 };
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < n && alive()) {
      const i = next++;
      const body = await toBlob(crop(frames[i], x0, y0, x1 - x0, y1 - y0));
      const url = `/api/admin/media?turn=${id}&n=${String(i).padStart(2, '0')}`;
      const send = () => ask(url, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body });
      let { ok, data, status } = await send();
      if (!ok && (status === 0 || status >= 500)) ({ ok, data } = await send());
      if (!ok) { next = n; throw new Error(String(data.error)); }
      size = data as typeof size;
      onStep(0.35 + (++sent / n) * 0.65);
    }
  }));
  if (!alive()) return null;
  const at = [(x0 / W - part.x) / part.w, (y0 / H - part.y) / part.h, (x1 - x0) / W / part.w, (y1 - y0) / H / part.h].map((v) => Math.round(v * 1e4) / 1e4);
  return { still, spin: { base: `/media/${id}`, count: n, w: size.w, h: size.h, at, still: still.src } };
}
