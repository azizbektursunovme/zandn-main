'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { telegram } from '@/lib/ask';
import { href, money } from '@/lib/config';
import { itemPath } from '@/lib/products';
import type { Drop, Lang } from '@/lib/types';
import { Icon } from '../Icon';
import { useShop } from '../Shop';
import { StageLink } from '../stage/StageLink';
import { Prop } from './Prop';

const MONTHS: Record<Lang, string[]> = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
};
/** "28-dekabr, 18:00", by the clock of Tashkent wherever the reader is. */
export function openingTime(at: number, lang: Lang) {
  const d = new Date(at + 5 * 3_600_000);
  const time = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return `${d.getUTCDate()}${lang === 'ru' ? ' ' : '-'}${MONTHS[lang][d.getUTCMonth()]}, ${time}`;
}

/** The time that is left, every second. `null` until the page runs in the browser: the server cannot know it. */
export function useLeft(at: number) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const look = () => setLeft(Math.max(0, at - Date.now()));
    look();
    const id = setInterval(look, 1000);
    return () => clearInterval(id);
  }, [at]);
  return left;
}
const parts = (ms: number) => { const s = Math.ceil(ms / 1000); return [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; };

/** Dark shelves until the set time; then the lamps come on one after another. `demo` only shows how it looks. */
export function DropWall({ drop, as: H = 'h1', demo }: { drop: Drop; as?: 'h1' | 'h2'; demo?: boolean }) {
  const { lang, t, products } = useShop();
  const router = useRouter();
  const left = useLeft(drop.at);
  const open = left === 0;
  const d = t.drop;

  // The shop sells the collection from this moment: its pages are asked for again.
  const asked = useRef(false);
  const all = drop.items.every((p) => products.some((x) => x.id === p.id));
  useEffect(() => {
    if (!open || demo || asked.current || all) return;
    asked.current = true;
    void fetch('/api/drop', { cache: 'no-store' }).then(() => router.refresh(), () => {});
  }, [open, demo, all, router]);

  const numbers = left === null ? null : parts(left);
  return (
    <section className="drop show" data-open={open || undefined}>
      <header className="drop__head">
        <H className="h2">{drop.title[lang]}</H>
        <p>{open ? d.light : d.dark}</p>
      </header>
      {open ? <p className="drop__opened" role="status">{d.opened}</p> : (
        <div className="drop__time">
          <p className="tiny">{d.left}{!demo && <span>{openingTime(drop.at, lang)}</span>}</p>
          <ol aria-hidden="true">{d.units.map((u, i) => <li key={u}><b key={numbers?.[i]}>{numbers ? String(numbers[i]).padStart(2, '0') : '··'}</b>{u}</li>)}</ol>
        </div>
      )}
      <ul className="drop__shelves" aria-hidden={!open || undefined}>
        {drop.items.map((p, i) => {
          const live = open && products.find((x) => x.id === p.id);
          const inside = <><Prop of={p} sizes="(min-width: 1000px) 18vw, 42vw" /><b>{open ? p.name[lang] : ' '}</b><small>{!open ? ' ' : p.price === null ? t.stage.sample : money(p.price, lang)}</small></>;
          return <li key={p.id} style={{ '--i': i } as React.CSSProperties}>{live && !demo ? <StageLink className="rack__link" to={itemPath(live)}>{inside}</StageLink> : <div className="rack__link">{inside}</div>}</li>;
        })}
      </ul>
      {!open && !demo && <a className="btn btn--line" href={telegram(`${d.ask} ${drop.title[lang]}`)} target="_blank" rel="noopener"><Icon name="bell" size={18} />{d.remind}</a>}
    </section>
  );
}

/** One line on the first wall, from the announcement until two weeks after the opening. */
export function DropLine() {
  const { drop } = useShop();
  return drop && <Line drop={drop} />;
}
function Line({ drop }: { drop: Drop }) {
  const { lang, t } = useShop();
  const left = useLeft(drop.at);
  if (left === null || Date.now() > drop.at + 14 * 86_400_000) return null;
  const [days, h, m, s] = parts(left);
  const u = t.drop.units;
  return (
    <Link className="filter-btn drop-line" href={href(lang, '/yangi')}>
      <i aria-hidden="true" />{drop.title[lang]}
      <span>{left === 0 ? t.drop.opened : days ? `${days} ${u[0]} ${h} ${u[1]}` : h ? `${h} ${u[1]} ${m} ${u[2]}` : `${m} ${u[2]} ${s} ${u[3]}`}</span>
    </Link>
  );
}
