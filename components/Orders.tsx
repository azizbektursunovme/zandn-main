'use client';

import { useEffect, useState } from 'react';
import { telegram } from '@/lib/ask';
import { CONTACT, money } from '@/lib/config';
import { itemPath } from '@/lib/products';
import type { OrderRecord } from '@/lib/types';
import { Icon } from './Icon';
import { Thumb } from './Panels';
import { useShop } from './Shop';
import { Prop } from './show/Prop';
import { Route } from './show/Route';
import { openingTime } from './show/Drop';
import { StageLink } from './stage/StageLink';

function Order({ order: o }: { order: OrderRecord }) {
  const { lang, t, products, dropOrder } = useShop();
  const s = t.orders;
  // Only the store knows how far an order is; without its answer the shelf stays at the first step.
  const [step, setStep] = useState<number | null>(null);
  useEffect(() => {
    if (o.mode !== 'api') return;
    const off = new AbortController();
    fetch(`/api/order/status?key=${encodeURIComponent(o.key)}`, { cache: 'no-store', signal: off.signal })
      .then((r) => r.json()).then((d: { step?: number | null }) => { if (typeof d.step === 'number') setStep(d.step); }, () => {});
    return () => off.abort();
  }, [o.key, o.mode]);

  const text = [s.message, '', o.number ? `${s.number}: ${o.number}` : `${s.from}: ${openingTime(o.at, lang)}`,
    ...o.items.map((i) => `• ${i.name[lang]}${i.size ? `, ${i.size}` : ''} × ${i.qty}`), `${t.cart.total}: ${money(o.total, lang)}`].join('\n').replace(/\u00a0/g, ' ');
  return (
    <li className="order">
      <header>
        <h2>{o.number ? `${s.number} ${o.number}` : openingTime(o.at, lang)}</h2>
        {o.number && <p>{openingTime(o.at, lang)}</p>}
        <b className="price">{money(o.total, lang)}</b>
      </header>
      <ul className="order__items">
        {o.items.map((i) => {
          const p = products.find((x) => x.id === i.id);
          return <li key={`${i.id}-${i.size}`}>{p && <Thumb product={p} />}<p>{p ? <StageLink to={itemPath(p)}>{i.name[lang]}</StageLink> : i.name[lang]}<small>{i.size && `${t.ui.size}: ${i.size}, `}{i.qty} {t.ui.pieces}</small></p></li>;
        })}
      </ul>
      <Route steps={s.steps as [string, string][]} at={step ?? 0} />
      {step === null && <p className="order__note">{o.mode === 'api' ? s.viaApi : s.unknown}</p>}
      <div className="row">
        <a className="btn" href={telegram(text)} target="_blank" rel="noopener"><Icon name="telegram" size={18} />{s.ask}</a>
        <a className="btn btn--line" href={CONTACT.phoneHref}>{CONTACT.phone}</a>
        <button type="button" className="text-btn" onClick={() => dropOrder(o.key)}>{s.remove}</button>
      </div>
    </li>
  );
}

/** Orders sent from this browser. They are kept only here, so another device shows none. */
export function Orders() {
  const { t, orders } = useShop();
  const s = t.orders;
  if (!orders.length) {
    return (
      <div className="blank">
        <Prop of="box" sizes="230px" lit eager />
        <h1 className="blank__title">{s.empty}</h1>
        <p>{s.emptyText}</p>
        <div className="row"><a className="btn" href={telegram(s.message)} target="_blank" rel="noopener">{s.ask}</a><StageLink className="btn btn--line" to="/katalog">{t.cart.go}</StageLink></div>
      </div>
    );
  }
  return (
    <>
      <header className="page__head"><h1 className="h2">{s.title}</h1><p className="doc__intro">{s.text}</p></header>
      <ul className="orders">{orders.map((o) => <Order key={o.key} order={o} />)}</ul>
    </>
  );
}
