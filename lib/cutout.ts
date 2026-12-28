/**
 * Takes the background off a photo of one thing, without any service or model: colours of the background are learned from the edge of the photo,
 * then the cheapest outline between the two is looked for (GrabCut) on a small copy, and its edge is drawn anew at full size.
 * Runs in a worker (cutout.worker.ts), so nothing here may touch the page.
 */
export type Raster = { data: Uint8ClampedArray; w: number; h: number };

const SMALL = 320;
const K = 5;

/* ---- the cheapest cut through a grid with eight neighbours (Boykov-Kolmogorov) ---- */

const TERMINAL = -1, ORPHAN = -2, NONE = -3;

/** `cap`: eight capacities per point, clockwise from the right; `tr`: what ties a point to the thing (+) or to the background (âˆ’). Gives 1 for the thing. */
function minCut(w: number, h: number, cap: Int32Array, tr: Int32Array): Uint8Array {
  const n = w * h;
  const off = [1, w + 1, w, w - 1, -1, -w - 1, -w, -w + 1];
  const tree = new Uint8Array(n);
  const parent = new Int8Array(n).fill(NONE);
  const ts = new Int32Array(n);
  const dist = new Int32Array(n);
  const waits = new Uint8Array(n);
  let queue: number[] = [];
  let head = 0;
  const wake = (p: number) => { if (!waits[p]) { waits[p] = 1; queue.push(p); } };
  for (let p = 0; p < n; p++) if (tr[p]) { tree[p] = tr[p] > 0 ? 1 : 2; parent[p] = TERMINAL; dist[p] = 1; wake(p); }

  let time = 0;
  let cur = -1;
  let orphans: number[] = [];
  for (;;) {
    if (cur < 0 || !tree[cur]) {
      cur = -1;
      while (head < queue.length) { const p = queue[head++]; waits[p] = 0; if (tree[p]) { cur = p; break; } }
      if (head > 200_000) { queue = queue.slice(head); head = 0; }
      if (cur < 0) break;
    }
    // Grow
    const p = cur;
    const fromThing = tree[p] === 1;
    let s = -1, dir = 0;
    for (let d = 0; d < 8; d++) {
      const q = p + off[d];
      const back = (d + 4) & 7;
      if (!((fromThing ? cap[p * 8 + d] : cap[q * 8 + back]) > 0)) continue;
      if (!tree[q]) { tree[q] = tree[p]; parent[q] = back; ts[q] = ts[p]; dist[q] = dist[p] + 1; wake(q); }
      else if (tree[q] !== tree[p]) { s = fromThing ? p : q; dir = fromThing ? d : back; break; }
      else if (ts[q] <= ts[p] && dist[q] > dist[p]) { parent[q] = back; ts[q] = ts[p]; dist[q] = dist[p] + 1; }
    }
    if (s < 0) { cur = -1; continue; }
    time++;

    // Push as much as fits through the way that was found
    const t = s + off[dir];
    let most = cap[s * 8 + dir];
    let i = s;
    for (; parent[i] !== TERMINAL; i += off[parent[i]]) most = Math.min(most, cap[(i + off[parent[i]]) * 8 + ((parent[i] + 4) & 7)]);
    most = Math.min(most, tr[i]);
    for (i = t; parent[i] !== TERMINAL; i += off[parent[i]]) most = Math.min(most, cap[i * 8 + parent[i]]);
    most = Math.min(most, -tr[i]);
    cap[s * 8 + dir] -= most;
    cap[t * 8 + ((dir + 4) & 7)] += most;
    for (i = s; parent[i] !== TERMINAL;) {
      const d = parent[i], up = i + off[d], k = up * 8 + ((d + 4) & 7);
      cap[k] -= most; cap[i * 8 + d] += most;
      if (!cap[k]) { parent[i] = ORPHAN; orphans.push(i); }
      i = up;
    }
    tr[i] -= most;
    if (!tr[i]) { parent[i] = ORPHAN; orphans.push(i); }
    for (i = t; parent[i] !== TERMINAL;) {
      const d = parent[i], up = i + off[d], k = i * 8 + d;
      cap[k] -= most; cap[up * 8 + ((d + 4) & 7)] += most;
      if (!cap[k]) { parent[i] = ORPHAN; orphans.push(i); }
      i = up;
    }
    tr[i] += most;
    if (!tr[i]) { parent[i] = ORPHAN; orphans.push(i); }

    // Find new parents for what was cut off
    for (let o = 0; o < orphans.length; o++) {
      const x = orphans[o];
      const thing = tree[x] === 1;
      let best = -1, least = 1e9;
      for (let d = 0; d < 8; d++) {
        const q = x + off[d];
        if (!((thing ? cap[q * 8 + ((d + 4) & 7)] : cap[x * 8 + d]) > 0) || tree[q] !== tree[x]) continue;
        let far = 0, j = q;
        for (;;) {
          if (ts[j] === time) { far += dist[j]; break; }
          const a = parent[j];
          far++;
          if (a === TERMINAL) { ts[j] = time; dist[j] = 1; break; }
          if (a < 0) { far = 1e9; break; }
          j += off[a];
        }
        if (far >= 1e9) continue;
        if (far < least) { least = far; best = d; }
        for (j = q; ts[j] !== time; j += off[parent[j]]) { ts[j] = time; dist[j] = far--; }
      }
      if (best >= 0) { parent[x] = best; ts[x] = time; dist[x] = least + 1; continue; }
      for (let d = 0; d < 8; d++) {
        const q = x + off[d];
        if (!tree[q] || tree[q] !== tree[x]) continue;
        const inside = cap[x * 8 + d] > 0 || cap[q * 8 + ((d + 4) & 7)] > 0;
        if (inside) wake(q);
        if (parent[q] >= 0 && q + off[parent[q]] === x) { parent[q] = ORPHAN; orphans.push(q); }
      }
      tree[x] = 0;
      parent[x] = NONE;
    }
    orphans = [];
  }
  return tree.map((v) => (v === 1 ? 1 : 0));
}

/* ---- colours ---- */

const LIN = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
function toLab(r: number, g: number, b: number, out: Float32Array, at: number) {
  const [R, G, B] = [LIN[r], LIN[g], LIN[b]];
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.9505), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.089);
  out[at] = 116 * y - 16; out[at + 1] = 500 * (x - y); out[at + 2] = 200 * (y - z);
}

type Mix = { mean: number[]; vari: number[]; base: number }[];

/** A few clouds of colour that describe the points in `which`. */
function mixture(lab: Float32Array, which: number[]): Mix {
  if (!which.length) return [{ mean: [50, 0, 0], vari: [4000, 4000, 4000], base: 20 }];
  const step = Math.max(1, Math.floor(which.length / 6000));
  const pts = which.filter((_, i) => i % step === 0);
  // Start from points as far from each other as possible
  const centres = [pts[pts.length >> 1]].map((p) => [lab[p * 3], lab[p * 3 + 1], lab[p * 3 + 2]]);
  const near = new Float32Array(pts.length).fill(1e9);
  while (centres.length < Math.min(K, pts.length)) {
    const c = centres[centres.length - 1];
    let far = 0, at = 0;
    pts.forEach((p, i) => { const d = (lab[p * 3] - c[0]) ** 2 + (lab[p * 3 + 1] - c[1]) ** 2 + (lab[p * 3 + 2] - c[2]) ** 2; if (d < near[i]) near[i] = d; if (near[i] > far) { far = near[i]; at = i; } });
    if (far < 9) break;
    centres.push([lab[pts[at] * 3], lab[pts[at] * 3 + 1], lab[pts[at] * 3 + 2]]);
  }
  let sums: number[][] = [];
  for (let round = 0; round < 8; round++) {
    sums = centres.map(() => [0, 0, 0, 0, 0, 0, 0]);
    for (const p of pts) {
      let k = 0, least = 1e9;
      centres.forEach((c, i) => { const d = (lab[p * 3] - c[0]) ** 2 + (lab[p * 3 + 1] - c[1]) ** 2 + (lab[p * 3 + 2] - c[2]) ** 2; if (d < least) { least = d; k = i; } });
      const s = sums[k];
      s[0]++;
      for (let c = 0; c < 3; c++) { const v = lab[p * 3 + c]; s[1 + c] += v; s[4 + c] += v * v; }
    }
    sums.forEach((s, i) => { if (s[0]) for (let c = 0; c < 3; c++) centres[i][c] = s[1 + c] / s[0]; });
  }
  return sums.flatMap((s, i) => {
    if (s[0] < pts.length * 0.004) return [];
    const vari = [0, 1, 2].map((c) => Math.max(c ? 3 : 5, s[4 + c] / s[0] - centres[i][c] ** 2));
    return [{ mean: centres[i], vari, base: -Math.log(s[0] / pts.length) + 0.5 * Math.log(vari[0] * vari[1] * vari[2]) }];
  });
}
function cost(mix: Mix, lab: Float32Array, p: number) {
  let least = 1e9;
  for (const { mean, vari, base } of mix) {
    const d = base + 0.5 * ((lab[p * 3] - mean[0]) ** 2 / vari[0] + (lab[p * 3 + 1] - mean[1]) ** 2 / vari[1] + (lab[p * 3 + 2] - mean[2]) ** 2 / vari[2]);
    if (d < least) least = d;
  }
  return Math.min(least, 60);
}

/* ---- the outline ---- */

function shrink(img: Raster, w: number, h: number) {
  const lab = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor((y * img.h) / h), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * img.h) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * img.w) / w), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * img.w) / w));
      let r = 0, g = 0, b = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { const i = (yy * img.w + xx) * 4; r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++; }
      toLab(Math.round(r / n), Math.round(g / n), Math.round(b / n), lab, (y * w + x) * 3);
    }
  }
  return lab;
}

/** Pieces of a mask with their size, by four neighbours. */
function pieces(mask: Uint8Array, w: number, h: number, value: number) {
  const id = new Int32Array(w * h);
  const list: { size: number; edge: boolean }[] = [{ size: 0, edge: false }];
  const stack: number[] = [];
  for (let start = 0; start < mask.length; start++) {
    if (id[start] || mask[start] !== value) continue;
    const me = list.length;
    const piece = { size: 0, edge: false };
    list.push(piece);
    id[start] = me;
    stack.push(start);
    while (stack.length) {
      const p = stack.pop()!;
      const x = p % w, y = (p / w) | 0;
      piece.size++;
      if (!x || !y || x === w - 1 || y === h - 1) piece.edge = true;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < mask.length && !id[q] && mask[q] === value) { id[q] = me; stack.push(q); }
    }
  }
  return { id, list };
}

/** `area`: 1 where the thing may be, drawn around it by hand. */
function outline(lab: Float32Array, w: number, h: number, area?: Uint8Array): Uint8Array {
  const n = w * h;
  const ring: number[] = [];
  const band = Math.max(2, Math.round(Math.min(w, h) * 0.02));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (area ? !area[y * w + x] : x < band || y < band || x >= w - band || y >= h - band) ring.push(y * w + x);
  let back = mixture(lab, ring);
  // The thing may run out of the picture: only the common colours of the edge are certainly background.
  const sure = back.filter((c) => Math.exp(0.5 * Math.log(c.vari[0] * c.vari[1] * c.vari[2]) - c.base) > 0.14);
  if (sure.length && !area) back = sure;
  const far = (p: number) => Math.min(...back.map(({ mean }) => Math.hypot((lab[p * 3] - mean[0]) * 0.8, lab[p * 3 + 1] - mean[1], lab[p * 3 + 2] - mean[2])));
  const away = Float32Array.from({ length: n }, (_, p) => far(p));
  const fixed = new Uint8Array(n);
  for (const p of ring) if (area || away[p] < 14) fixed[p] = 1;
  let mask: Uint8Array = Uint8Array.from(away, (d, p) => (!fixed[p] && d > 13 ? 1 : 0));
  if (area) mask = area.slice();
  else if (mask.reduce((s, v) => s + v, 0) < n * 0.01) mask = Uint8Array.from(away, (d, p) => (!fixed[p] && d > 5 ? 1 : 0));

  // How much a border between two neighbours costs: little where the colour changes.
  const near = [[1, 0], [1, 1], [0, 1], [-1, 1]];
  let sum = 0, count = 0;
  const diff = (p: number, q: number) => (lab[p * 3] - lab[q * 3]) ** 2 + (lab[p * 3 + 1] - lab[q * 3 + 1]) ** 2 + (lab[p * 3 + 2] - lab[q * 3 + 2]) ** 2;
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) { const p = y * w + x; sum += diff(p, p + 1) + diff(p, p + w); count += 2; }
  const beta = 1 / Math.max(1, (2 * sum) / count);
  const links = new Int32Array(n * 8);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) near.forEach(([dx, dy], d) => {
    const xx = x + dx, yy = y + dy;
    if (xx < 0 || xx >= w || yy >= h) return;
    const p = y * w + x, q = yy * w + xx;
    const c = Math.round(((100 * 45) / Math.hypot(dx, dy)) * Math.exp(-beta * diff(p, q))) + 60;
    links[p * 8 + d] = c;
    links[q * 8 + d + 4] = c;
  });

  for (let round = 0; round < 4; round++) {
    const inside: number[] = [], outside: number[] = [];
    mask.forEach((v, p) => (v ? inside : outside).push(p));
    if (inside.length < n * 0.004) break;
    const [thing, ground] = [mixture(lab, inside), mixture(lab, outside)];
    const tr = Int32Array.from({ length: n }, (_, p) => (fixed[p] ? -90_000 : Math.round(100 * (cost(ground, lab, p) - cost(thing, lab, p)))));
    const next = minCut(w, h, links.slice(), tr);
    let moved = 0;
    next.forEach((v, p) => { if (v !== mask[p]) moved++; });
    mask = next;
    if (moved < n * 0.0015) break;
  }

  // A rough floor leaves a ragged line: every point goes with most of its neighbours.
  for (const r of [2, 1]) { const most = blur(Float32Array.from(mask), w, h, r); mask = mask.map((v, p) => (fixed[p] ? 0 : most[p] > 0.5 ? 1 : 0)); }

  // Specks go, and so do pinholes; the opening of a handle stays open.
  const things = pieces(mask, w, h, 1);
  const largest = Math.max(1, ...things.list.map((c) => c.size));
  mask = mask.map((v, p) => (v && things.list[things.id[p]].size >= largest * 0.05 ? 1 : 0));
  const holes = pieces(mask, w, h, 0);
  // A stripe in the colour of the floor is thin; an opening is wide and shows the floor.
  const deep = new Float32Array(holes.list.length), wide = new Float32Array(holes.list.length);
  const core = Math.max(3, Math.round(Math.min(w, h) * 0.022));
  const open = blur(Float32Array.from(mask, (v) => 1 - v), w, h, core);
  mask.forEach((v, p) => { if (!v) { deep[holes.id[p]] += away[p]; if (open[p] > 0.97) wide[holes.id[p]]++; } });
  return mask.map((v, p) => { if (v) return 1; const c = holes.list[holes.id[p]]; return !c.edge && (c.size < largest * 0.002 || !wide[holes.id[p]] || deep[holes.id[p]] / c.size > 12) ? 1 : 0; });
}

/* ---- the edge at full size ---- */

/** Mean of a square around every point, in two passes. */
function blur(src: Float32Array, w: number, h: number, r: number) {
  const mid = new Float32Array(src.length), out = new Float32Array(src.length);
  const size = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let s = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) s += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { mid[row + x] = s / size; s += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)]; }
  }
  for (let x = 0; x < w; x++) {
    let s = 0;
    for (let y = -r; y <= r; y++) s += mid[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = s / size; s += mid[Math.min(h - 1, y + r + 1) * w + x] - mid[Math.max(0, y - r) * w + x]; }
  }
  return out;
}

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** The picture without its background. `found` is false when nothing stood out from it: the picture comes back whole then. */
export function cutout(img: Raster, area?: Uint8Array): Raster & { found: boolean } {
  const { w, h } = img;
  const scale = Math.min(1, SMALL / Math.max(w, h));
  const [sw, sh] = [Math.max(8, Math.round(w * scale)), Math.max(8, Math.round(h * scale))];
  const allowed = area && Uint8Array.from({ length: sw * sh }, (_, p) => area[Math.min(h - 1, Math.floor(((((p / sw) | 0) + 0.5) * h) / sh)) * w + Math.min(w - 1, Math.floor((((p % sw) + 0.5) * w) / sw))]);
  const small = outline(shrink(img, sw, sh), sw, sh, allowed);
  const share = small.reduce((s, v) => s + v, 0) / small.length;
  const data = new Uint8ClampedArray(img.data);
  if (share < 0.004 || share > 0.985) return { data, w, h, found: false };

  const mask = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = clamp(((y + 0.5) * sh) / h - 0.5, 0, sh - 1), y0 = Math.floor(fy), y1 = Math.min(sh - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = clamp(((x + 0.5) * sw) / w - 0.5, 0, sw - 1), x0 = Math.floor(fx), x1 = Math.min(sw - 1, x0 + 1), tx = fx - x0;
      mask[y * w + x] = (small[y0 * sw + x0] * (1 - tx) + small[y0 * sw + x1] * tx) * (1 - ty) + (small[y1 * sw + x0] * (1 - tx) + small[y1 * sw + x1] * tx) * ty;
    }
  }
  const step = Math.max(1, 1 / scale);
  const r = Math.max(2, Math.round(step * 1.6));
  const soft = blur(mask, w, h, r);
  // Certain colours on both sides of the edge, carried into the strip between them.
  const [inW, outW] = [Float32Array.from(soft, (v) => (v > 0.985 ? 1 : 0)), Float32Array.from(soft, (v) => (v < 0.015 ? 1 : 0))];
  const reach = r * 3;
  const [inN, outN] = [blur(inW, w, h, reach), blur(outW, w, h, reach)];
  const side = (c: number, weight: Float32Array) => { const v = new Float32Array(w * h); for (let p = 0; p < v.length; p++) v[p] = weight[p] ? img.data[p * 4 + c] : 0; return blur(v, w, h, reach); };
  const [F, B] = [[0, 1, 2].map((c) => side(c, inW)), [0, 1, 2].map((c) => side(c, outW))];

  const alpha = new Float32Array(w * h);
  for (let p = 0; p < mask.length; p++) {
    const at = p * 4;
    let a = soft[p] > 0.985 ? 1 : soft[p] < 0.015 ? 0 : -1;
    if (a < 0) {
      const plain = smooth(0.3, 0.7, soft[p]);
      if (inN[p] < 0.004 || outN[p] < 0.004) a = plain;
      else {
        let dot = 0, len = 0;
        for (let c = 0; c < 3; c++) { const fc = F[c][p] / inN[p], bc = B[c][p] / outN[p]; dot += (img.data[at + c] - bc) * (fc - bc); len += (fc - bc) ** 2; }
        // Where both sides look alike the colour says nothing, the outline decides.
        const trust = smooth(500, 3200, len);
        a = plain * (1 - trust) + smooth(0.12, 0.8, clamp(dot / Math.max(1, len))) * trust;
        a = Math.min(a, smooth(0.02, 0.3, soft[p]));
        a = Math.max(a, smooth(0.75, 0.97, soft[p]));
      }
    }
    alpha[p] = a;
  }
  // One soft step from the thing to nothing, without single points left hanging.
  const even = blur(alpha, w, h, Math.max(1, Math.round(step * 0.4)));
  for (let p = 0; p < mask.length; p++) {
    const at = p * 4;
    const sure = soft[p] > 0.985 || soft[p] < 0.015;
    const a = sure ? alpha[p] : smooth(0.22, 0.86, even[p]);
    // The light of the old background goes off the edge.
    if (!sure && a > 0.02 && inN[p] >= 0.004 && outN[p] >= 0.004) {
      const own = smooth(0.45, 1, a);
      for (let c = 0; c < 3; c++) { const bc = B[c][p] / outN[p], fc = F[c][p] / inN[p]; data[at + c] = clamp((img.data[at + c] - (1 - a) * bc) / a, fc - 70, fc + 70) * own + fc * (1 - own); }
    }
    data[at + 3] = Math.round(a * 255);
  }
  return { data, w, h, found: true };
}

/**
 * For frames of a turning thing in front of one flat blue or green: that colour goes, whatever the outline, so nothing flickers from frame to frame.
 * Null when the edge of the picture is not such a colour.
 */
export function keyOut(img: Raster): (Raster & { found: boolean }) | null {
  const { data, w, h } = img;
  const edge: number[] = [];
  const band = Math.max(2, Math.round(h * 0.012));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (y < band || x < band || x >= w - band) edge.push((y * w + x) * 4);
  const middle = [0, 1, 2].map((c) => { const v = edge.map((i) => data[i + c]).sort((a, b) => a - b); return v[v.length >> 1]; });
  const d = middle[2] > middle[1] ? 2 : 1;
  const others = [0, 1, 2].filter((c) => c !== d);
  const full = middle[d] - Math.max(...others.map((c) => middle[c]));
  if (full < 70) return null;
  const like = edge.filter((i) => [0, 1, 2].every((c) => Math.abs(data[i + c] - middle[c]) < 34)).length;
  if (like < edge.length * 0.85) return null;

  const out = new Uint8ClampedArray(data);
  const alpha = new Float32Array(w * h);
  let seen = 0;
  for (let p = 0; p < alpha.length; p++) {
    const at = p * 4;
    const spill = data[at + d] - Math.max(data[at + others[0]], data[at + others[1]]);
    alpha[p] = clamp((1 - clamp(spill / full) - 0.24) / 0.62);
    if (alpha[p] > 0.5) seen++;
  }
  if (seen < alpha.length * 0.004) return null;
  // Inside, the thing keeps its own colour; only along its edge the light of the background is taken off.
  const solid = blur(Float32Array.from(alpha, (a) => (a > 0.97 ? 1 : 0)), w, h, 3);
  for (let p = 0; p < alpha.length; p++) {
    const [a, at] = [alpha[p], p * 4];
    if (a > 0.02 && solid[p] < 1) {
      for (let c = 0; c < 3; c++) out[at + c] = (data[at + c] - (1 - a) * middle[c]) / a;
      const inside = smooth(0.7, 1, solid[p]);
      const clean = Math.min(out[at + d], Math.max(out[at + others[0]], out[at + others[1]]) * 1.05 + 2);
      out[at + d] = out[at + d] * inside + clean * (1 - inside);
    }
    out[at + 3] = Math.round(a * 255);
  }
  return { data: out, w, h, found: true };
}

/** Takes away the area of one colour around a point: what the outline has left of a shadow or a hanger. Changes the picture itself. */
export function wand(img: Raster, x: number, y: number, tolerance: number) {
  const { data, w, h } = img;
  const start = y * w + x;
  if (!data[start * 4 + 3]) return false;
  const lab = new Float32Array(3), first = new Float32Array(3);
  toLab(data[start * 4], data[start * 4 + 1], data[start * 4 + 2], first, 0);
  const seen = new Uint8Array(w * h);
  const stack = [start];
  const gone: number[] = [];
  seen[start] = 1;
  while (stack.length) {
    const p = stack.pop()!;
    const at = p * 4;
    if (data[at + 3]) {
      toLab(data[at], data[at + 1], data[at + 2], lab, 0);
      if (Math.hypot(lab[0] - first[0], lab[1] - first[1], lab[2] - first[2]) > tolerance) continue;
      gone.push(p);
    } else continue;
    const px = p % w;
    for (const q of [px ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < seen.length && !seen[q]) { seen[q] = 1; stack.push(q); }
  }
  for (const p of gone) data[p * 4 + 3] = 0;
  // Its rim is half of the colour that went.
  for (const p of gone) for (const q of [p - 1, p + 1, p - w, p + w]) if (q >= 0 && q < seen.length && data[q * 4 + 3] > 110) data[q * 4 + 3] = 110;
  return true;
}

/** Takes a thin strip off all around: the last trace of the floor along a hem. Changes the picture itself. */
export function narrow({ data, w, h }: Raster) {
  const r = Math.max(1, Math.round(Math.max(w, h) / 700));
  const around = blur(Float32Array.from({ length: w * h }, (_, p) => data[p * 4 + 3] / 255), w, h, r);
  for (let p = 0; p < around.length; p++) data[p * 4 + 3] = Math.min(data[p * 4 + 3], 255 * smooth(0.62, 0.98, around[p]));
}

/** The box around everything that can be seen, or null for an empty picture. */
export function bounds({ data, w, h }: Raster) {
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Whether the picture came without a background already. */
export function isCut({ data }: Raster) {
  let clear = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 20) clear++;
  return clear > data.length / 4 / 25;
}
