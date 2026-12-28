'use client';

import Image from 'next/image';
import Link, { useLinkStatus } from 'next/link';
import { useDeferredValue, useEffect, useEffectEvent, useRef, useState } from 'react';
import { DELIVERY, href, money } from '@/lib/config';
import { covers, itemPath, shelfViews, wallPath, type ForSale } from '@/lib/products';
import { ownSize, sizeKind } from '@/lib/match';
import { searchProducts } from '@/lib/search';
import { GROUPS } from '@/lib/sections';
import { on } from '@/lib/site';
import type { Product } from '@/lib/types';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { OrderDone, useOrder } from './Order';
import { PhoneField } from './PhoneField';
import { MAX_QTY, useShop } from './Shop';
import { Box, Prop } from './show/Prop';
import { ShareDialog } from './ShareDialog';
import { StageLink } from './stage/StageLink';
import { usePath } from './usePath';

export function Thumb({ product }: { product: Product }) {
  const img = shelfViews(product)[0];
  return <span className="thumb"><Image src={img.src} width={img.w} height={img.h} sizes="80px" alt="" /></span>;
}

export function Quantity({ value, max, onChange }: { value: number; max: number; onChange: (n: number) => void }) {
  const { t } = useShop();
  return (
    <div className="qty" role="group" aria-label={t.ui.qty}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label={t.ui.less}><Icon name="minus" size={16} /></button>
      <output>{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t.ui.more}><Icon name="plus" size={16} /></button>
    </div>
  );
}

export function CartLines({ onLink }: { onLink?: () => void }) {
  const { lang, t, rows, setQty } = useShop();
  return (
    <ul className="lines">
      {rows.map(({ line, product, ok }, i) => (
        <li data-off={!ok || undefined} style={{ '--i': i } as React.CSSProperties} key={`${line.id}-${line.size}-${line.colour}`}>
          {product ? <Thumb product={product} /> : <span className="thumb" />}
          <div className="lines__body">
            {product ? <StageLink to={itemPath(product)} onClick={onLink}>{product.name[lang]}</StageLink> : <span>{t.cart.gone}</span>}
            {line.size && <small>{t.ui.size}: {line.size}</small>}
            {product && (ok ? <Quantity value={line.qty} max={Math.min(MAX_QTY, product.stock)} onChange={(n) => setQty(line, n)} /> : <small>{t.ui.soldOut}</small>)}
          </div>
          <div className="lines__end">
            {product && ok && <b className="price">{money(product.price * line.qty, lang)}</b>}
            <button type="button" className="text-btn" onClick={() => setQty(line, 0)}>{t.ui.remove}</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Totals() {
  const { lang, t, subtotal } = useShop();
  return (
    <>
      <dl className="totals"><div className="totals__sum"><dt>{t.cart.total}</dt><dd>{money(subtotal, lang)}</dd></div></dl>
      {subtotal < DELIVERY.freeFrom && <p className="totals__note">{t.cart.apart}</p>}
    </>
  );
}

/** Shows inside a link that its page is still on the way. */
function Busy() {
  return <i className="busy" data-on={useLinkStatus().pending || undefined} aria-hidden="true" />;
}

function CartPanel() {
  const { lang, t, panel, open, rows, count, subtotal } = useShop();
  const close = () => open(null);
  // The drawer stays until the form is there, so a slow connection never shows a dead moment.
  const path = usePath();
  const there = path === '/buyurtma';
  const isCart = useEffectEvent(() => { if (panel === 'cart') open(null); });
  useEffect(() => { if (there) isCart(); }, [there]);
  const left = DELIVERY.freeFrom - subtotal;
  return (
    <Dialog open={panel === 'cart'} onClose={close} className="drawer" label={t.cart.title} closeLabel={t.ui.close}>
      <h2 className="dialog__title">{t.cart.title}</h2>
      {rows.length === 0 ? (
        <div className="blank">
          <Prop of="box" sizes="180px" lit />
          <p className="blank__title">{t.cart.empty}</p>
          <p>{t.cart.emptyText}</p>
          <StageLink className="btn" to="/katalog" onClick={close}>{t.cart.go}</StageLink>
        </div>
      ) : (
        <>
          {on('meter') && <div className="free-meter">
            <p>{left > 0 ? <>{t.cart.left} <b>{money(left, lang)}</b></> : t.cart.reached}</p>
            <span className="free-meter__way" style={{ '--p': Math.min(1, subtotal / DELIVERY.freeFrom) } as React.CSSProperties} aria-hidden="true"><i /><span><Box sizes="40px" /></span></span>
          </div>}
          <div className="drawer__scroll"><CartLines onLink={close} /></div>
          <div className="drawer__foot">
            <Totals />
            {count > 0 && <Link className="btn btn--wide" href={href(lang, '/buyurtma')} onClick={there ? close : undefined}>{t.cart.checkout}<Busy /></Link>}
          </div>
        </>
      )}
    </Dialog>
  );
}

function SearchPanel() {
  const { lang, t, panel, open, products } = useShop();
  const [q, setQ] = useState('');
  const query = useDeferredValue(q);
  const input = useRef<HTMLInputElement>(null);
  const isOpen = panel === 'search';
  useEffect(() => { if (isOpen) input.current?.focus(); else setQ(''); }, [isOpen]);
  const close = () => open(null);
  // What can be bought comes before the samples.
  const found = query.trim() ? searchProducts(products, query).sort((a, b) => Number(a.price === null) - Number(b.price === null)) : [];
  return (
    <Dialog open={isOpen} onClose={close} className="search" label={t.ui.search} closeLabel={t.ui.close}>
      <label className="search__field">
        <Icon name="search" size={24} />
        <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search.placeholder} aria-label={t.ui.search} autoComplete="off" enterKeyHint="search" />
      </label>
      <div aria-live="polite">
        {!query.trim() ? (
          <ul className="finds">
            {covers(products).map((p, i) => <li key={p.id} style={{ '--i': i } as React.CSSProperties}><StageLink className="rack__link" to={wallPath(p.group)} onClick={close}><Prop of={p} sizes="(min-width: 1000px) 9vw, 28vw" /><b>{GROUPS[p.group][lang]}</b></StageLink></li>)}
          </ul>
        ) : found.length ? (
          <ul className="finds search__list">
            {found.slice(0, 20).map((p, i) => (
              <li key={p.id} style={{ '--i': i } as React.CSSProperties}>
                <StageLink className="rack__link" to={itemPath(p)} onClick={close}>
                  <Prop of={p} sizes="(min-width: 1000px) 9vw, 28vw" />
                  <b>{p.name[lang]}</b>
                  <small>{p.price === null ? t.stage.sample : money(p.price, lang)}</small>
                </StageLink>
              </li>
            ))}
          </ul>
        ) : (
          <div className="blank blank--left"><p className="blank__title">{t.search.none}</p><p>{t.search.noneText}</p></div>
        )}
      </div>
    </Dialog>
  );
}

function QuickForm({ product: p, first }: { product: ForSale; first: string | null }) {
  const { lang, t, openQuick, remember, mine } = useShop();
  const { state, send, reset, keep } = useOrder();
  const form = useRef<HTMLFormElement>(null);
  const typed = useRef({ name: '', phone: '' });
  const right = (key: string) => setErrors(({ [key]: _, ...rest }) => rest);
  const [size, setSize] = useState(first ?? ownSize(p.sizes, mine[sizeKind(p.group) ?? 'kiyim']));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const lines = [{ id: p.id, size, colour: p.colours[0]?.name.uz ?? null, qty: 1 }];
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get('name') ?? '').trim();
    const phone = String(data.get('phone') ?? '');
    const next: Record<string, string> = {};
    if (p.sizes.length && !size) next.size = t.ui.chooseSize;
    if (name.length < 2) next.name = t.checkout.errors.name;
    if (phone.replace(/\D/g, '').length !== 9) next.phone = t.checkout.errors.phone;
    setErrors(next);
    const wrong = Object.keys(next)[0];
    if (wrong) { form.current?.querySelector<HTMLElement>(wrong === 'size' ? '.chip' : `[name="${wrong}"]`)?.focus(); return; }
    typed.current = { name, phone };
    const result = await send({ kind: 'oneclick', lang, name, phone, total: state.price ?? p.price, lines });
    if (result?.ok && result.mode === 'api') keep(lines, result);
  }

  const done = state.result?.ok ? state.result : null;
  if (done) return <OrderDone result={done} compact onBack={() => openQuick(null)} onEdit={reset} onSend={() => keep(lines, done)} />;
  return (
    <form onSubmit={submit} ref={form} noValidate onInput={(e) => right((e.target as HTMLInputElement).name)}>
      <h2 className="dialog__title">{t.ui.oneClick}</h2>
      <div className="quick__item"><Thumb product={p} /><div><p>{p.name[lang]}</p><b className="price">{money(p.price, lang)}</b></div></div>
      <p className="quick__text">{t.checkout.quickText}</p>
      {p.sizes.length > 0 && (
        <fieldset className="field">
          <legend>{t.ui.size}</legend>
          <div className="chips">{p.sizes.map((s) => <button type="button" key={s} className="chip" aria-pressed={s === size} onClick={() => { setSize(s); remember(sizeKind(p.group), s); right('size'); }}>{s}</button>)}</div>
          {errors.size && <p className="field__error" role="alert">{errors.size}</p>}
        </fieldset>
      )}
      <label className="field">
        <span>{t.checkout.name}</span>
        <input name="name" defaultValue={typed.current.name} maxLength={80} autoComplete="name" aria-invalid={!!errors.name} />
        {errors.name && <em className="field__error" role="alert">{errors.name}</em>}
      </label>
      <PhoneField label={t.checkout.phone} error={errors.phone} initial={typed.current.phone} />
      {state.error && <p className="field__error" role="alert">{state.error}</p>}
      <button className="btn btn--wide" aria-disabled={state.busy}>{state.busy ? t.checkout.sending : t.checkout.quickSubmit}</button>
    </form>
  );
}

function QuickOrder() {
  const { t, quick, openQuick } = useShop();
  return (
    <Dialog open={!!quick} onClose={() => openQuick(null)} className="quick" label={t.ui.oneClick} closeLabel={t.ui.close}>
      {quick && <QuickForm key={quick.product.id} product={quick.product} first={quick.size} />}
    </Dialog>
  );
}

export function Panels() {
  const { message } = useShop();
  return (
    <>
      <CartPanel />
      {on('search') && <SearchPanel />}
      <QuickOrder />
      <ShareDialog />
      <p className="toast" role="status" data-on={message ? '' : undefined}>{message}</p>
    </>
  );
}
