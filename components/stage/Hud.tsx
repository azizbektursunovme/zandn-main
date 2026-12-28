'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { notifyText, telegram } from '@/lib/ask';
import { CONTACT, href, instalment, money, PAYMENTS } from '@/lib/config';
import { ownSize, sizeKind } from '@/lib/match';
import { discount, isForSale, shelfViews } from '@/lib/products';
import { GROUPS } from '@/lib/sections';
import { on } from '@/lib/site';
import type { Product } from '@/lib/types';
import { Icon } from '../Icon';
import { flyToCart, useShop } from '../Shop';
import { WishButton } from '../WishButton';
import { Goes } from './Goes';

/** Name in the upper left corner; price, size and the buy button on the right. */
export function Hud({ product: p, view, onView }: { product: Product; view: number; onView: (i: number) => void }) {
  const { lang, t, add, say, openQuick, mine, remember } = useShop();
  const kind = sizeKind(p.group);
  const [picked, setSize] = useState<string | null>(null);
  const kept = kind ? ownSize(p.sizes, mine[kind]) : null;
  const size = picked ?? kept;
  const [error, setError] = useState(false);
  const [put1, setPut] = useState(0);
  useEffect(() => { if (!put1) return; const id = setTimeout(() => setPut(0), 1900); return () => clearTimeout(id); }, [put1]);
  // The shelf answers a choice with a flare of its light.
  const flare = (to: number) => document.querySelector('.fig[data-at="0"] .glow')?.animate([{ filter: 'blur(14px) brightness(1)' }, { filter: `blur(18px) brightness(${to})`, offset: 0.3 }, { filter: 'blur(14px) brightness(1)' }], { duration: 620, easing: 'ease-out' });
  const sizes = useRef<HTMLDivElement>(null);
  const views = shelfViews(p);
  const own = views.length - p.otherColours.filter((i) => i.kind === 'studio').length;
  const sale = isForSale(p);
  const soldOut = sale && p.stock < 1;
  const off = discount(p);
  // Another colour is only a picture of the same listing: what is sold here is the item's own one.
  const other = view >= own;
  const plan = on('split') && PAYMENTS.find((x) => x.months === 3);
  const split = plan && instalment(p.price ?? 0, 3, plan.markup!);

  function put() {
    if (!sale) return;
    if (p.sizes.length && !size) {
      setError(true);
      sizes.current?.querySelector('button')?.focus();
      return;
    }
    add({ id: p.id, size, colour: p.colours[0]?.name.uz ?? null, qty: 1 });
    flyToCart(document.querySelector('.fig[data-at="0"] .piece img:last-of-type'));
    flare(2);
    setPut((n) => n + 1);
    say(t.ui.added);
  }

  return (
    <div className="hud">
      <div className="hud__left">
      <div className="hud__name">
        <p className="tiny">{GROUPS[p.group][lang]}<span>{sale ? p.sku : t.stage.sample}</span></p>
        <h1 tabIndex={-1}>{p.name[lang]}</h1>
        <p className="hud__sub">{sale ? t.stage.made : t.stage.sampleText}</p>
      </div>
      <Goes product={p} />
      </div>
      <div className="hud__buy">
        <div className="hud__price">
          <p className="hud__colour">{other ? <span>{t.stage.other}</span> : p.colours.map((c) => <span key={c.name.uz}><i style={{ background: c.hex }} />{c.name[lang]}</span>)}</p>
          {sale
            ? <p className="price">{p.oldPrice && <s>{money(p.oldPrice, lang)}</s>}<b>{money(p.price, lang)}</b>{off > 0 && <em>−{off}%</em>}</p>
            : <p className="price"><b>{t.stage.sample}</b></p>}
          {soldOut && <p className="hud__none">{t.ui.soldOut}</p>}
        </div>
        {p.sizes.length > 0 && (
          <div className="hud__size" ref={sizes}>
            <p className="hud__label"><span id="hud-size" role={error ? 'alert' : undefined} data-error={error || undefined}>{error ? t.ui.chooseSize : !picked && kept ? <>{t.ui.size}<small>{t.ui.mySize}</small></> : t.ui.size}</span>{on('olcham') && <Link href={href(lang, '/olcham-jadvali')}>{t.product.sizeGuide}</Link>}</p>
            <div className="hud__sizes" role="group" aria-labelledby="hud-size">
              {p.sizes.map((s) => <button type="button" key={s} aria-pressed={s === size} onClick={() => { setSize(s); remember(kind, s); setError(false); flare(1.5); }}>{s}</button>)}
            </div>
          </div>
        )}
        <div className="hud__act">
          {(!sale || soldOut) && !other ? (
            <a className="pill" href={telegram(notifyText(lang, p, size))} target="_blank" rel="noopener"><span>{t.stage.notify}</span><i><Icon name="bell" size={18} /></i></a>
          ) : !other ? (
            <button type="button" className="pill" data-put={put1 > 0 || undefined} onClick={put}>
              <span>{put1 ? t.ui.added : t.ui.addLong}</span>
              <i><Icon name={put1 ? 'check' : 'bag'} size={18} /></i>
            </button>
          ) : (
            <a className="pill" href={CONTACT.telegramUrl} target="_blank" rel="noopener"><span>{t.stage.sampleAsk}</span><i><Icon name="telegram" size={18} /></i></a>
          )}
          {on('wish') && <WishButton product={p} />}
        </div>
        {split && sale && !soldOut && !other && <p className="hud__split">{t.stage.split[0]} {money(split.monthly, lang)}{lang === 'ru' ? ' ' : ''}{t.stage.split[1]} {money(split.total, lang)}</p>}
        <div className="hud__more">
          {on('oneclick') && sale && !soldOut && !other && <button type="button" onClick={() => openQuick({ product: p, size })}>{t.ui.oneClick}</button>}
          {(!sale || soldOut) && !other && <a href={CONTACT.telegramUrl} target="_blank" rel="noopener">{t.stage.sampleAsk}</a>}
          <Link href="#tafsilot" replace>{t.stage.details}</Link>
        </div>
        {views.length > 1 && (
          <div className="hud__views" role="group" aria-label={t.stage.views}>
            {views.map((v, i) => (
              <button type="button" key={v.src} aria-pressed={i === view} aria-label={`${i < own ? t.stage.studio : t.stage.other}, ${i + 1}`} onClick={() => onView(i)}>
                <Image src={v.src} width={v.w} height={v.h} sizes="48px" alt="" />
              </button>
            ))}
            {other && <p>{t.stage.other}. <a href={CONTACT.telegramUrl} target="_blank" rel="noopener">{t.product.othersNote}</a></p>}
          </div>
        )}
      </div>
    </div>
  );
}
