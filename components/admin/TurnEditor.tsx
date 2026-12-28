'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProductImage, Spin } from '@/lib/types';
import { Icon } from '../Icon';
import type { TurnFile } from './files';
import type { ModelTurn } from './model';
import { Sheet, Switch } from './parts';
import { Range } from './PhotoEditor';
import { toBlob } from './raster';
import { build, face, openFrames, type FrameTurn, type Turn } from './turn';

const NAMES = { model: '3D modelni tayyorlash', video: 'Videodan 360° aylanish', gif: 'GIF’dan 360° aylanish', pictures: 'Suratlardan 360° aylanish' };

/** Makes a full turn for the shop out of a 3D model, a video or photos taken around the thing. The owner only shows which side is the front. */
export function TurnEditor({ file, onDone, onPicture, onClose }: { file: TurnFile; onDone: (still: ProductImage, spin: Spin) => void; /** Only the front, as an ordinary picture. */ onPicture: (picture: Blob) => void; onClose: () => void }) {
  const [state, setState] = useState<'reading' | 'ready' | 'sending'>('reading');
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [plays, setPlays] = useState(false);
  const [height, setHeight] = useState(6);
  const [light, setLight] = useState(100);
  const [bare, setBare] = useState(true);
  const [back, setBack] = useState(false);
  const [part, setPart] = useState<[number, number]>([0, 0]);
  const [length, setLength] = useState(0);
  const view = useRef<HTMLCanvasElement>(null);
  const turn = useRef<Turn | null>(null);
  const front = useRef(0);
  const step = useRef(0);
  const held = useRef<{ x: number; from: number } | null>(null);
  const alive = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const draw = useCallback(() => {
    const [t, c] = [turn.current, view.current];
    if (!t || !c) return;
    const from = t.look(front.current + step.current);
    if (!from) return;
    if (c.width !== from.width || c.height !== from.height) { c.width = from.width; c.height = from.height; }
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(from, 0, 0);
  }, []);
  const steps = useCallback((done: number, all: number, what: 'read' | 'cut') => { if (alive.current) setProgress(`${what === 'read' ? 'Kadrlar olinmoqda' : 'Foni olinmoqda'} ${done}/${all}`); }, []);
  const missed = (t: FrameTurn) => { const n = t.missed(); setNote(n === t.count ? 'Fon ajralmadi. Bir xil rangli fonda olingan video yoki surat kerak.' : n ? `${n} ta kadrda fon ajralmadi, o‘rniga yonidagisi qo‘yildi.` : Math.max(t.look(0).width, t.look(0).height) < 480 ? 'Fayl kichik ekan, saytda xira ko‘rinadi. Kattaroq o‘lchamdagisi bo‘lsa, o‘shani yuklang.' : ''); };

  useEffect(() => {
    alive.current = true;
    let mine: Turn | null = null;
    void (async () => {
      try {
        if (file.kind === 'model') {
          setProgress('Model ochilmoqda');
          const { openModel } = await import('./model');
          const m = await openModel(file.main, file.files);
          mine = m;
          if (m.plain) setNote('Bu faylda rang yo‘q ekan, model bir xil rangda chiqdi. Rangi kerak bo‘lsa, GLB yoki teksturali fayl yuklang.');
        } else {
          setProgress('Fayl ochilmoqda');
          const f = await openFrames(file, steps);
          mine = f;
          if (alive.current) { setLength(f.length); setPart([0, f.length]); missed(f); }
        }
        if (!alive.current) { mine.close(); return; }
        turn.current = mine;
        setState('ready');
        draw();
      } catch (e) { if (alive.current) setError((e as Error).message); }
    })();
    return () => { alive.current = false; clearTimeout(timer.current); turn.current = null; mine?.close(); };
  }, [file, draw, steps]);

  useEffect(() => {
    if (!plays) { step.current = 0; draw(); return; }
    let raf = 0, last = performance.now();
    const go = (now: number) => {
      const t = turn.current;
      if (!t) return;
      // One turn in five seconds.
      step.current += (((now - last) / 5000) * t.count * (back ? -1 : 1)) % t.count;
      last = now;
      draw();
      raf = requestAnimationFrame(go);
    };
    raf = requestAnimationFrame(go);
    return () => cancelAnimationFrame(raf);
  }, [plays, back, draw]);

  const busy = state !== 'ready';
  const aim = (at: number) => { front.current = at; draw(); };
  const model = file.kind === 'model' ? () => turn.current as ModelTurn : null;
  const frames = () => turn.current as FrameTurn;
  const tip = (axis: 'x' | 'z') => { try { model!().tip(axis); draw(); } catch (e) { setNote((e as Error).message); } };
  const cutPart = (next: [number, number]) => {
    setPart(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setPlays(false);
      setState('reading');
      frames().range(...next, steps).then(() => { if (!alive.current) return; missed(frames()); front.current = 0; setState('ready'); draw(); }, (e) => { if (alive.current) setError((e as Error).message); });
    }, 600);
  };
  const finish = async (whole: boolean) => {
    setPlays(false);
    setState('sending');
    setProgress('Tayyorlanmoqda');
    // Lets the window show that it works before the browser gets busy.
    await new Promise((r) => setTimeout(r, 30));
    try {
      const t = turn.current!;
      const at = t.smooth ? front.current : Math.round(front.current);
      if (!whole) { const { c } = await face(t, at, light); const blob = await toBlob(c); if (alive.current) onPicture(blob); return; }
      const made = await build(t, { front: at, back, light }, (share) => { if (alive.current) setProgress(`Saqlanmoqda ${Math.round(share * 100)}%`); }, () => alive.current);
      if (made && alive.current) onDone(made.still, made.spin);
    } catch (e) {
      if (!alive.current) return;
      setNote((e as Error).message);
      setState('ready');
    }
  };

  return (
    <Sheet label={NAMES[file.kind]} className="adm-photo" onClose={onClose}>
      <header><h2 className="dialog__title">{NAMES[file.kind]}</h2></header>
      {error ? <div className="adm-photo__error"><p role="alert">{error}</p><button type="button" className="btn" onClick={onClose}>Yopish</button></div> : (
        <>
          <div className="adm-photo__view adm-turn" role="slider" aria-label="Old tomoni" aria-valuemin={0} aria-valuemax={360} aria-valuenow={0} tabIndex={0}
            onPointerDown={(e) => { if (busy || e.button) return; setPlays(false); e.currentTarget.setPointerCapture(e.pointerId); held.current = { x: e.clientX, from: front.current + step.current }; step.current = 0; }}
            onPointerMove={(e) => { const h = held.current; if (h) aim(h.from + ((e.clientX - h.x) / e.currentTarget.clientWidth) * turn.current!.count * 0.6 * (back ? -1 : 1)); }}
            onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }}
            onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d || busy) return; e.preventDefault(); setPlays(false); aim(front.current + d); }}>
            <canvas ref={view} style={{ filter: light === 100 ? undefined : `brightness(${light}%)`, opacity: state === 'reading' ? 0 : 1 }} />
            {busy && <p className="adm-photo__busy" role="status"><i className="busy" data-on="" />{progress}</p>}
          </div>
          <div className="adm-photo__side">
            <p className="adm-note">Buyumni chapga yoki o‘ngga surib, old tomonini o‘zingizga qarating. Tokchada shunday turadi.</p>
            {note && <p className="adm-note adm-turn__note" role="status">{note}</p>}
            <button type="button" className="chip" aria-pressed={plays} disabled={busy} onClick={() => setPlays(!plays)}><Icon name="turn" size={16} />{plays ? 'To‘xtatish' : 'Aylantirib ko‘rish'}</button>
            {model && (
              <>
                <div className="field"><span>Model yotib qolgan bo‘lsa</span><div className="chips">
                  <button type="button" className="chip" disabled={busy} onClick={() => tip('x')}>Oldinga ag‘darish</button>
                  <button type="button" className="chip" disabled={busy} onClick={() => tip('z')}>Yonga ag‘darish</button>
                </div></div>
                <Range label="Qarash balandligi" value={height} min={0} max={35} unit="°" onChange={(v) => { setHeight(v); if (!busy) { model().height(v); draw(); } }} />
              </>
            )}
            {length > 0 && (
              <>
                <Range label="Aylanish boshlanadigan joyi" value={part[0]} min={0} max={Math.round((length - 0.4) * 10) / 10} step={0.1} unit=" s" onChange={(v) => { if (state !== 'sending') cutPart([v, Math.max(part[1], v + 0.4)]); }} />
                <Range label="To‘liq aylanib bo‘lgan joyi" value={Math.round(part[1] * 10) / 10} min={0.4} max={Math.round(length * 10) / 10} step={0.1} unit=" s" onChange={(v) => { if (state !== 'sending') cutPart([Math.min(part[0], v - 0.4), Math.min(v, length)]); }} />
              </>
            )}
            <Range label="Yorqinligi" value={light} min={70} max={140} unit="%" onChange={setLight} />
            {!model && <Switch label="Fonini olib tashlash" on={bare} disabled={busy} onChange={(on) => { setBare(on); frames().bare(on); draw(); }} />}
            {!model && <Switch label="Teskari aylansin" note="Saytda surgan tomonga aylanmasa" on={back} disabled={busy} onChange={setBack} />}
            <button type="button" className="btn btn--wide" disabled={busy} onClick={() => void finish(true)}><Icon name="check" size={18} />360° qilib qo‘shish</button>
            <button type="button" className="btn btn--line btn--wide" disabled={busy} onClick={() => void finish(false)}>Faqat old suratini olish</button>
          </div>
        </>
      )}
    </Sheet>
  );
}
