'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { bounds, isCut, narrow, wand, type Raster } from '@/lib/cutout';
import type { ProductImage } from '@/lib/types';
import { Icon } from '../Icon';
import { Sheet } from './parts';
import { cut, pen, readPhoto, surface, toBlob } from './raster';
import { upload } from './state';

type Tool = 'area' | 'erase' | 'restore' | 'wand';
const TOOLS: [Tool, string, string][] = [
  ['area', 'Belgilash', 'Kiyim atrofini barmoq yoki sichqoncha bilan aylantirib chizing: faqat ichidagisi qoladi.'],
  ['wand', 'Bir bosishda', 'Ortiqcha joyga bosing: shu rangdagi qism o‘chadi.'],
  ['erase', 'O‘chirish', 'Ortiqcha joyni surtib o‘chiring.'],
  ['restore', 'Qaytarish', 'O‘chib ketgan joyni surtib qaytaring.'],
];

/** Turns a photo into a thing for the shelf: takes the background off, lets it be corrected by hand, and uploads the result. */
export function PhotoEditor({ file, step, onDone, onClose }: { file: Blob; step?: string; onDone: (image: ProductImage) => void; onClose: () => void }) {
  const [state, setState] = useState<'reading' | 'cutting' | 'ready' | 'sending'>('reading');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [tool, setTool] = useState<Tool>('area');
  const [brush, setBrush] = useState(5);
  const [spread, setSpread] = useState(12);
  const [tilt, setTilt] = useState(0);
  const [quarter, setQuarter] = useState(0);
  const [flip, setFlip] = useState(false);
  const [light, setLight] = useState(100);
  const [size, setSize] = useState({ w: 1, h: 1 });
  const [trail, setTrail] = useState<[number, number][]>([]);
  const [steps, setSteps] = useState(0);
  const view = useRef<HTMLCanvasElement>(null);
  const under = useRef<HTMLCanvasElement>(null);
  const first = useRef<Raster | null>(null);
  const now = useRef<Raster | null>(null);
  const past = useRef<Uint8ClampedArray[]>([]);
  const last = useRef<[number, number] | null>(null);
  const alive = useRef(true);

  const show = useCallback((x = 0, y = 0, w = 1e5, h = 1e5) => {
    const r = now.current;
    if (!r || !view.current) return;
    pen(view.current).putImageData(new ImageData(r.data as Uint8ClampedArray<ArrayBuffer>, r.w, r.h), 0, 0, x, y, Math.min(w, r.w), Math.min(h, r.h));
  }, []);
  const keep = () => { past.current = [...past.current.slice(-11), new Uint8ClampedArray(now.current!.data)]; setSteps(past.current.length); };
  const back = () => { const data = past.current.pop(); if (data) { now.current = { ...now.current!, data }; setSteps(past.current.length); show(); } };

  const run = useCallback(async (area?: Uint8Array) => {
    setState('cutting');
    setNote('');
    try {
      const out = await cut(first.current!, area);
      if (!alive.current) return;
      now.current = { data: out.data, w: out.w, h: out.h };
      if (!out.found) setNote('Fon o‘zi ajralmadi. «Belgilash» bilan kiyim atrofini chizib ko‘rsating.');
    } catch (e) { setNote((e as Error).message); }
    if (!alive.current) return;
    setState('ready');
    show();
  }, [show]);

  useEffect(() => {
    alive.current = true;
    void (async () => {
      try {
        const r = await readPhoto(file);
        if (!alive.current) return;
        first.current = r;
        now.current = { ...r, data: new Uint8ClampedArray(r.data) };
        setSize({ w: r.w, h: r.h });
        for (const c of [view.current!, under.current!]) { c.width = r.w; c.height = r.h; }
        pen(under.current!).putImageData(new ImageData(r.data as Uint8ClampedArray<ArrayBuffer>, r.w, r.h), 0, 0);
        show();
        if (isCut(r)) { setNote('Suratning foni yo‘q ekan, shundayligicha olindi.'); setState('ready'); } else await run();
      } catch (e) { setError((e as Error).message); }
    })();
    return () => { alive.current = false; };
  }, [file, run, show]);

  /** The point of the picture under the finger, whichever way the picture is turned. */
  const at = (e: React.PointerEvent): [number, number] => {
    const el = view.current!;
    const box = el.getBoundingClientRect();
    const a = (-(quarter * 90 + tilt) * Math.PI) / 180;
    const [dx, dy] = [e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2];
    const scale = size.w / el.offsetWidth / (quarter % 2 ? Math.min(size.w / size.h, size.h / size.w) : 1);
    const x = (dx * Math.cos(a) - dy * Math.sin(a)) * (flip ? -1 : 1), y = dx * Math.sin(a) + dy * Math.cos(a);
    return [x * scale + size.w / 2, y * scale + size.h / 2];
  };
  const rub = (from: [number, number], to: [number, number]) => {
    const r = now.current!, was = first.current!;
    const radius = (Math.max(r.w, r.h) * brush) / 200;
    const [x0, x1] = [Math.max(0, Math.floor(Math.min(from[0], to[0]) - radius)), Math.min(r.w - 1, Math.ceil(Math.max(from[0], to[0]) + radius))];
    const [y0, y1] = [Math.max(0, Math.floor(Math.min(from[1], to[1]) - radius)), Math.min(r.h - 1, Math.ceil(Math.max(from[1], to[1]) + radius))];
    const [vx, vy] = [to[0] - from[0], to[1] - from[1]];
    const len = vx * vx + vy * vy || 1;
    const rim = Math.max(1.5, radius * 0.14);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = Math.min(1, Math.max(0, ((x - from[0]) * vx + (y - from[1]) * vy) / len));
      const force = Math.min(1, (radius - Math.hypot(x - from[0] - t * vx, y - from[1] - t * vy)) / rim);
      if (force <= 0) continue;
      const i = (y * r.w + x) * 4;
      if (tool === 'erase') r.data[i + 3] = Math.min(r.data[i + 3], 255 * (1 - force));
      else if (was.data[i + 3] * force > r.data[i + 3]) { r.data[i] = was.data[i]; r.data[i + 1] = was.data[i + 1]; r.data[i + 2] = was.data[i + 2]; r.data[i + 3] = was.data[i + 3] * force; }
    }
    show(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  };

  const press = (e: React.PointerEvent) => {
    if (state !== 'ready' || e.button) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    if (tool === 'wand') {
      const [x, y] = p.map(Math.round);
      if (x < 0 || y < 0 || x >= size.w || y >= size.h) return;
      keep();
      if (wand(now.current!, x, y, spread)) show(); else { past.current.pop(); setSteps(past.current.length); }
      return;
    }
    keep();
    last.current = p;
    if (tool === 'area') setTrail([p]); else rub(p, p);
  };
  const move = (e: React.PointerEvent) => {
    if (!last.current) return;
    const p = at(e);
    if (tool === 'area') { if (Math.hypot(p[0] - last.current[0], p[1] - last.current[1]) > size.w / 150) { setTrail((t) => [...t, p]); last.current = p; } return; }
    rub(last.current, p);
    last.current = p;
  };
  const release = () => {
    if (!last.current) return;
    last.current = null;
    if (tool !== 'area') return;
    const points = trail;
    setTrail([]);
    const c = surface(size.w, size.h);
    const ctx = pen(c);
    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.fill();
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    const area = new Uint8Array(size.w * size.h);
    let inside = 0;
    for (let i = 0; i < area.length; i++) if (data[i * 4 + 3] > 127) { area[i] = 1; inside++; }
    if (inside < area.length * 0.01) { past.current.pop(); setSteps(past.current.length); setNote('Kiyim atrofini to‘liq aylantirib chizing.'); return; }
    void run(area);
  };

  const finish = async () => {
    setState('sending');
    setNote('');
    try {
      const r = now.current!;
      const data = new Uint8ClampedArray(r.data);
      if (light !== 100) for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) data[i + c] = (data[i + c] * light) / 100;
      const flat = surface(r.w, r.h);
      pen(flat).putImageData(new ImageData(data, r.w, r.h), 0, 0);
      const a = ((quarter * 90 + tilt) * Math.PI) / 180;
      const [cos, sin] = [Math.abs(Math.cos(a)), Math.abs(Math.sin(a))];
      const turned = surface(Math.ceil(r.w * cos + r.h * sin), Math.ceil(r.w * sin + r.h * cos));
      const ctx = pen(turned);
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(turned.width / 2, turned.height / 2);
      ctx.rotate(a);
      ctx.scale(flip ? -1 : 1, 1);
      ctx.drawImage(flat, -r.w / 2, -r.h / 2);
      // No empty room around it: the lowest point stands on the glass.
      const box = bounds({ data: ctx.getImageData(0, 0, turned.width, turned.height).data, w: turned.width, h: turned.height });
      if (!box) throw new Error('Surat bo‘sh qoldi. «Ortga» bosib, qaytadan belgilang.');
      const out = surface(box.w, box.h);
      pen(out).drawImage(turned, -box.x, -box.y);
      const image = await upload(await toBlob(out));
      if (alive.current) onDone(image);
    } catch (e) {
      if (!alive.current) return;
      setNote((e as Error).message);
      setState('ready');
    }
  };

  const busy = state !== 'ready';
  return (
    <Sheet label="Suratni tayyorlash" className="adm-photo" onClose={onClose}>
      <header><h2 className="dialog__title">Suratni tayyorlash{step && <small> {step}</small>}</h2></header>
      {error ? <div className="adm-photo__error"><p role="alert">{error}</p><button type="button" className="btn" onClick={onClose}>Yopish</button></div> : (
        <>
          <div role="group" className="adm-photo__view" data-tool={tool} onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release}
            onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); back(); } }} tabIndex={0} aria-label="Surat">
            <div className="adm-photo__turn" style={{ aspectRatio: `${size.w} / ${size.h}`, '--ar': size.w / size.h, transform: `rotate(${quarter * 90 + tilt}deg) scaleX(${flip ? -1 : 1})${quarter % 2 ? ` scale(${Math.min(size.w / size.h, size.h / size.w)})` : ''}` } as React.CSSProperties}>
              <canvas ref={under} className="adm-photo__under" data-on={(!busy && (tool === 'restore' || tool === 'area')) || state === 'cutting' || undefined} />
              <canvas ref={view} style={{ filter: light === 100 ? undefined : `brightness(${light}%)` }} />
              {trail.length > 1 && <svg viewBox={`0 0 ${size.w} ${size.h}`}><path d={`M${trail.map((p) => p.map(Math.round).join(' ')).join('L')}Z`} vectorEffect="non-scaling-stroke" /></svg>}
            </div>
            {busy && <p className="adm-photo__busy" role="status"><i className="busy" data-on="" />{state === 'sending' ? 'Saqlanmoqda' : 'Fon olinmoqda'}</p>}
          </div>
          <div className="adm-photo__side">
            <div className="adm-photo__tools" role="group" aria-label="Asboblar">{TOOLS.map(([key, name]) => <button type="button" className="chip" key={key} aria-pressed={tool === key} disabled={busy} onClick={() => setTool(key)}>{name}</button>)}</div>
            <p className="adm-note" role="status">{note || TOOLS.find(([k]) => k === tool)![2]}</p>
            {(tool === 'erase' || tool === 'restore') && <Range label="Mo‘yqalam" value={brush} min={1} max={16} onChange={setBrush} />}
            {tool === 'wand' && <Range label="Qamrovi" value={spread} min={4} max={36} onChange={setSpread} />}
            <Range label="Qiyaligi" value={tilt} min={-20} max={20} step={0.5} unit="°" onChange={setTilt} />
            <Range label="Yorqinligi" value={light} min={70} max={140} unit="%" onChange={setLight} />
            <div className="chips">
              <button type="button" className="chip" disabled={busy || !steps} onClick={back}>Ortga</button>
              <button type="button" className="chip" disabled={busy} onClick={() => { keep(); narrow(now.current!); show(); }}>Chetini toraytirish</button>
              <button type="button" className="chip" disabled={busy} onClick={() => setQuarter((quarter + 1) % 4)}>Burish 90°</button>
              <button type="button" className="chip" aria-pressed={flip} disabled={busy} onClick={() => setFlip(!flip)}>Ko‘zgu</button>
              <button type="button" className="chip" disabled={busy} onClick={() => { keep(); void run(); }}>Fonini qayta olish</button>
              <button type="button" className="chip" disabled={busy} onClick={() => { keep(); now.current = { ...first.current!, data: new Uint8ClampedArray(first.current!.data) }; show(); setNote('Fon qaytdi. Shu holda surat tokchada to‘rtburchak bo‘lib turadi.'); }}>Asl surat</button>
            </div>
            <button type="button" className="btn btn--wide" disabled={busy} onClick={() => void finish()}><Icon name="check" size={18} />Tayyor</button>
          </div>
        </>
      )}
    </Sheet>
  );
}

export function Range({ label, value, min, max, step = 1, unit = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (n: number) => void }) {
  return <label className="adm-range"><span>{label}<output>{value}{unit}</output></span><input type="range" value={value} min={min} max={max} step={step} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}
