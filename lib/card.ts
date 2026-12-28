import { shelfViews } from './products';
import type { Product } from './types';

/** Sizes of the picture that goes to a friend: a post and a story. */
export const CARD = { post: [1080, 1350], story: [1080, 1920] } as const;
export type CardKind = keyof typeof CARD;

const load = (src: string) => new Promise<HTMLImageElement>((done, fail) => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => fail(new Error(src));
  img.src = src;
});

/** The light under a shelf: drawn very small and stretched, which makes it soft in every browser. */
function beam(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const c = document.createElement('canvas');
  [c.width, c.height] = [48, 24];
  const g = c.getContext('2d')!;
  const down = g.createLinearGradient(0, 0, 0, 24);
  down.addColorStop(0, 'rgba(247,104,26,.98)');
  down.addColorStop(0.3, 'rgba(194,48,15,.76)');
  down.addColorStop(1, 'rgba(90,14,18,0)');
  g.fillStyle = down;
  g.fillRect(0, 0, 48, 24);
  g.globalCompositeOperation = 'destination-in';
  const across = g.createLinearGradient(0, 0, 48, 0);
  for (const [at, a] of [[0, 0], [0.12, 1], [0.88, 1], [1, 0]]) across.addColorStop(at, `rgba(0,0,0,${a})`);
  g.fillStyle = across;
  g.fillRect(0, 0, 48, 24);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(c, x, y, w, h);
}

/** Breaks a name into lines that fit. */
function lines(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) { out.push(line); line = word; } else line = next;
  }
  return [...out, line];
}

/** One item or an outfit on lit shelves, as a picture that looks like the shop. */
export async function drawCard(kind: CardKind, items: Product[], text: { title: string; note: string; site: string }): Promise<Blob> {
  const [W, H] = CARD[kind];
  const css = getComputedStyle(document.documentElement);
  const sans = css.getPropertyValue('--font-sans').trim() || 'sans-serif';
  const serif = css.getPropertyValue('--font-logo').trim() || 'serif';
  const [[wall, glass, ...pictures]] = await Promise.all([
    Promise.all(['/stage/wall.webp', '/stage/shelf-low-lit.webp', ...items.map((p) => shelfViews(p)[0].src)].map(load)),
    document.fonts.load(`500 80px ${serif}`, 'Z&N').catch(() => []),
    document.fonts.load(`600 60px ${sans}`, text.title).catch(() => []),
  ]);

  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const ctx = canvas.getContext('2d')!;
  const cover = Math.max(W / wall.width, H / wall.height) * 1.1;
  ctx.drawImage(wall, (W - wall.width * cover) / 2, (H - wall.height * cover) / 2, wall.width * cover, wall.height * cover);
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  for (const [at, a] of [[0, 0.62], [0.2, 0.36], [0.7, 0.36], [1, 0.8]]) shade.addColorStop(at, `rgba(24,16,17,${a})`);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  const side = 84;
  ctx.fillStyle = '#f7f0ea';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `500 76px ${serif}`;
  ctx.fillText('Z&N', side, kind === 'story' ? 210 : 140);

  // The writing stands at the bottom, the shelves share what is left above it.
  ctx.font = `600 62px ${sans}`;
  const name = lines(ctx, text.title, W - side * 2).slice(0, 3);
  const foot = kind === 'story' ? 250 : 96;
  const head = H - foot - 74 - name.length * 68;
  const top = kind === 'story' ? 250 : items.length > 1 ? 76 : 190;
  // A shirt and trousers need more height than shoes.
  const parts = items.map((_, i) => { const v = shelfViews(items[i])[0]; return Math.max(0.42, Math.min(1, v.h / v.w)); });
  const gap = items.length > 1 ? 56 : 150;
  const free = head - 24 - top - gap * items.length;
  let y = top;
  pictures.forEach((img, i) => {
    const room = (free * parts[i]) / parts.reduce((a, b) => a + b, 0);
    y += room;
    const s = Math.min((W - side * 2) / img.width, room / img.height) * items[i].fit;
    const w = img.width * s, h = img.height * s;
    const glassW = Math.min(W - 80, Math.max(w * 1.12, 420));
    beam(ctx, (W - glassW * 1.04) / 2, y + 8, glassW * 1.04, items.length > 1 ? 110 : 210);
    ctx.drawImage(glass, (W - glassW) / 2, y - glassW * 0.014, glassW, (glassW * 75) / 1600);
    ctx.save();
    ctx.shadowColor = 'rgba(17,9,11,.55)';
    [ctx.shadowOffsetX, ctx.shadowOffsetY, ctx.shadowBlur] = [22, 14, 30];
    ctx.drawImage(img, (W - w) / 2, y - h, w, h);
    ctx.restore();
    y += gap;
  });

  ctx.fillStyle = '#f7f0ea';
  ctx.font = `600 62px ${sans}`;
  name.forEach((l, i) => ctx.fillText(l, side, head + 40 + i * 68));
  ctx.font = `600 44px ${sans}`;
  ctx.fillStyle = '#ffbd80';
  ctx.fillText(text.note, side, H - foot + 10);
  ctx.font = `500 34px ${sans}`;
  ctx.fillStyle = '#e0d5cf';
  ctx.textAlign = 'right';
  ctx.fillText(text.site, W - side, H - foot + 10);
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/jpeg', 0.9));
}
