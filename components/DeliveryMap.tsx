'use client';

import { useEffect, useRef, useState } from 'react';
import map from '@/content/map.json';
import { ART } from '@/lib/art';
import { DELIVERY, money, REGIONS } from '@/lib/config';
import { useShop } from './Shop';
import { calm } from './show/useScroll';

type Shape = { x: number; y: number; d: string };
const shapes = map.regions as Record<string, Shape>;

/* The country lies on a table and is seen from the side: x leans with the depth, y is shortened. */
const LEAN = -0.12;
const FLAT = 0.62;
const TILT = `matrix(1 0 ${LEAN} ${FLAT} 30 96)`;
const THICK = 9;
const spot = ({ x, y }: Shape) => ({ x: x + LEAN * y + 30, y: FLAT * y + 96 });
const HUB = spot(shapes['toshkent-shahri']);

/** Half the width of the parcel, in units of the map. */
const B = 29;

export function DeliveryMap({ as: H = 'h2', title, intro }: { as?: 'h1' | 'h2'; title?: string; intro?: string }) {
  const { lang, t } = useShop();
  const [key, setKey] = useState('samarqand');
  const line = useRef<SVGPathElement>(null);
  const parcel = useRef<SVGGElement>(null);
  const shade = useRef<SVGEllipseElement>(null);
  const ring = useRef<SVGEllipseElement>(null);
  const region = REGIONS.find((r) => r.key === key)!;
  const home = key === 'toshkent-shahri';
  const to = spot(shapes[key]);
  const far = Math.hypot(to.x - HUB.x, to.y - HUB.y);
  const top = Math.min(HUB.y, to.y) - 40 - far * 0.3;
  const way = home ? `M${HUB.x} ${HUB.y - 150}L${to.x} ${to.y}` : `M${HUB.x.toFixed(1)} ${HUB.y.toFixed(1)}Q${((HUB.x + to.x) / 2).toFixed(1)} ${top.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;

  // The parcel flies in an arc, its shadow runs over the ground, and the region answers with a ring of light.
  useEffect(() => {
    if (calm()) return;
    const length = line.current!.getTotalLength();
    const duration = 700 + Math.min(900, far * 1.6);
    const timing: KeyframeAnimationOptions = { duration, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'backwards' };
    const run = [
      line.current!.animate([{ strokeDasharray: length, strokeDashoffset: length }, { strokeDasharray: length, strokeDashoffset: 0 }], timing),
      parcel.current!.animate([{ offsetDistance: '0%' }, { offsetDistance: '100%' }], timing),
      parcel.current!.firstElementChild!.animate([{ transform: 'none' }, { transform: 'scale(1.12, .84)' }, { transform: 'scale(.96, 1.05)' }, { transform: 'none' }], { delay: duration - 40, duration: 380, easing: 'ease-out' }),
      shade.current!.animate([{ transform: `translate(${HUB.x - to.x}px, ${HUB.y - to.y}px) scale(1)`, opacity: 0.6 }, { transform: `translate(${(HUB.x - to.x) / 2}px, ${(HUB.y - to.y) / 2}px) scale(.55)`, opacity: 0.25 }, { transform: 'none', opacity: 0.6 }], timing),
      ring.current!.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { delay: duration - 60, duration: 900, easing: 'ease-out', fill: 'backwards' }),
    ];
    return () => run.forEach((a) => a.cancel());
  }, [key, far, to.x, to.y]);

  return (
    <section className="map show" id="xarita">
      <div className="map__head">
        <H className="h2">{title ?? `${t.map.title} ${t.map.accent}`}</H>
        <p>{intro ?? t.map.text}</p>
      </div>
      <div className="map__grid">
        <svg className="map__svg" viewBox="0 0 800 452" role="group" aria-label={t.map.pick}>
          <defs>
            <g id="land">{REGIONS.map((r) => <path key={r.key} d={shapes[r.key].d} />)}</g>
            <radialGradient id="ground"><stop offset="0" stopColor="#0e0809" stopOpacity=".75" /><stop offset="1" stopColor="#0e0809" stopOpacity="0" /></radialGradient>
          </defs>
          <ellipse cx="400" cy="296" rx="390" ry="120" fill="url(#ground)" />
          <g className="map__edge" transform={TILT}>{[THICK, THICK * 0.66, THICK * 0.33].map((y) => <use key={y} href="#land" y={y / FLAT} />)}</g>
          <g transform={TILT}>
            {REGIONS.map((r) => (
              <path key={r.key} d={shapes[r.key].d} className="map__region" onClick={() => setKey(r.key)}><title>{r.name[lang]}</title></path>
            ))}
            <path d={shapes.aral.d} className="map__water" />
          </g>
          <g key={key} className="map__lift">
            <g className="map__side" transform={TILT}>{[14, 11, 8, 5, 2].map((y) => <path key={y} d={shapes[key].d} transform={`translate(0 ${y})`} />)}</g>
            <path d={shapes[key].d} transform={TILT} className="map__top" />
          </g>
          <ellipse ref={ring} cx={to.x} cy={to.y - 9} rx="70" ry="30" className="map__ring" />
          <ellipse ref={shade} cx={to.x} cy={to.y - 8} rx="30" ry="9" className="map__shade" />
          <path ref={line} d={way} transform="translate(0 -9)" className="map__route" data-off={home || undefined} />
          <circle cx={HUB.x} cy={HUB.y - 2} r="4.500" className="map__hub" />
          <g ref={parcel} className="map__parcel" style={{ offsetPath: `path("${way}")`, offsetDistance: '100%', offsetRotate: '0deg' }}>
            <g>
              <image href={ART.box.src} x={-B} y={-B * 1.225 - 7} width={B * 2} height={B * 1.225} />
              <image href={ART.lid.src} x={-B * 1.04} y={-B * 1.225 - 11} width={B * 2.08} height={B * 0.184} />
              <text x="0" y={-B * 0.42 - 7} textAnchor="middle">Z&amp;N</text>
            </g>
          </g>
        </svg>
        <div className="map__panel">
          <label className="field">
            <span>{t.map.pick}</span>
            <select value={key} onChange={(e) => setKey(e.target.value)}>
              {REGIONS.map((r) => <option key={r.key} value={r.key}>{r.name[lang]}</option>)}
            </select>
          </label>
          <div aria-live="polite">
            <p className="map__name" key={key}>{region.name[lang]}</p>
            <dl>
              <div><dt>{t.map.lead}</dt><dd>{DELIVERY.leadDays} {t.map.leadUnit}</dd></div>
              <div><dt>{t.map.days}</dt><dd>+ {region.days} {t.map.dayUnit}</dd></div>
              <div><dt>{t.map.price}</dt><dd>{money(DELIVERY.price, lang)}<small>{money(DELIVERY.freeFrom, lang)}{lang === 'ru' ? ' ' : ''}{t.map.free}</small></dd></div>
            </dl>
          </div>
          <p className="map__note">{t.map.note}</p>
        </div>
      </div>
      <p className="map__credit tiny">{t.map.credit}</p>
    </section>
  );
}
