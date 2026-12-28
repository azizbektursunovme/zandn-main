'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CONTACT, DELIVERY, href, instalment, money, PAYMENTS, REGIONS } from '@/lib/config';
import { isForSale } from '@/lib/products';
import { on } from '@/lib/site';
import type { CartLine } from '@/lib/types';
import { OrderDone, useOrder } from './Order';
import { CartLines, Totals } from './Panels';
import { PhoneField } from './PhoneField';
import { useShop } from './Shop';
import { Parcel } from './show/Parcel';
import { Prop } from './show/Prop';
import { StageLink } from './stage/StageLink';

/** What was typed survives a look at an item or a reload; it is gone with the tab. */
const DRAFT = 'zn-order';
function readDraft(): Record<string, string> {
  try { return JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') ?? {}; } catch { return {}; }
}
const keepDraft = (form: HTMLFormElement | null) => { try { sessionStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(new FormData(form!)))); } catch { /* no storage */ } };
const dropDraft = () => { try { sessionStorage.removeItem(DRAFT); } catch { /* same */ } };

const sameLines = (a: CartLine[], b: CartLine[]) => JSON.stringify(a) === JSON.stringify(b);

export function Checkout() {
  const { t, rows, count, products } = useShop();
  const order = useOrder();
  const [left, setLeft] = useState(false);
  const [sent, setSent] = useState<CartLine[]>([]);
  const { state, reset } = order;
  const c = t.checkout;
  const lines = rows.map((r) => r.line);
  const result = state.result?.ok ? state.result : null;
  // The store has the order: the lid goes on as soon as the things are in the box.
  useEffect(() => {
    if (!result) { setLeft(false); return; }
    if (result.mode !== 'api') return;
    const id = setTimeout(() => setLeft(true), 1900);
    return () => clearTimeout(id);
  }, [result]);

  if (result) {
    // The text was written for the cart as it was: once the cart changes, the form comes back.
    if (result.mode === 'telegram' && !sameLines(sent, lines)) reset();
    return (
      <div className="finish show">
        <OrderDone result={result} onEdit={reset} onSend={() => { order.keep(sent, result); setLeft(true); window.scrollTo({ top: 0 }); }} />
        <Parcel items={[...new Set(sent.map((l) => l.id))].flatMap((id) => products.find((p) => p.id === id) ?? [])} state={left ? 'sent' : 'packed'} />
      </div>
    );
  }
  if (!count) {
    return (
      <>
        <div className="page__head"><h1 className="h2">{c.how}</h1></div>
        <ol className="rack rack--3 show">
          {c.steps.map(([title, text], i) => (
            <li key={title} style={{ '--i': i } as React.CSSProperties}><span className="rack__link"><Prop of={[products.find(isForSale) ?? 'bell', 'letter', 'plane'][i] as 'plane'} sizes="(min-width: 1000px) 18vw, 40vw" eager /><b>{title}</b><span>{text}</span></span></li>
          ))}
        </ol>
        <div className="row">
          <StageLink className="btn" to="/katalog">{t.cart.go}</StageLink>
          <a className="btn btn--line" href={CONTACT.telegramUrl} target="_blank" rel="noopener">{c.byTelegram}</a>
        </div>
      </>
    );
  }

  return <OrderForm order={order} onSent={() => setSent(lines)} />;
}

function OrderForm({ order: { state, send, reset, keep }, onSent }: { order: ReturnType<typeof useOrder>; onSent: () => void }) {
  const { lang, t, rows, subtotal, clear } = useShop();
  // Only ever mounted in the browser: the server knows no cart.
  const [draft] = useState(readDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [payment, setPayment] = useState(PAYMENTS.some((p) => p.key === draft.payment) ? draft.payment : PAYMENTS[0].key);
  // These follow the form, not the other way round: a list whose value React holds would jump back between the choice and its event.
  const [region, setRegion] = useState(draft.region ?? '');
  const [deliver, setDeliver] = useState(on('delivery') && ('name' in draft ? draft.delivery === 'on' : true));
  const form = useRef<HTMLFormElement>(null);
  const c = t.checkout;

  const plan = PAYMENTS.find((p) => p.key === payment);
  const split = plan?.months ? instalment(subtotal, plan.months, plan.markup!) : null;
  const due = state.price ?? split?.total ?? subtotal;
  const days = REGIONS.find((r) => r.key === region)?.days;
  // The light under the chosen things grows with every field that is ready.
  const ready = (d: Record<string, unknown>, to: boolean) => {
    const keys = to ? ['name', 'phone', 'region', 'address'] : ['name', 'phone'];
    return keys.filter((k) => String(d[k] ?? '').trim().length > (k === 'phone' ? 11 : k === 'address' ? 4 : 1)).length / keys.length;
  };
  const [light, setLight] = useState(() => ready(draft, deliver));

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const text = (k: string) => String(d.get(k) ?? '').trim();
    const next: Record<string, string> = {};
    if (text('name').length < 2) next.name = c.errors.name;
    if (text('phone').replace(/\D/g, '').length !== 9) next.phone = c.errors.phone;
    if (deliver && !text('region')) next.region = c.errors.region;
    if (deliver && text('address').length < 5) next.address = c.errors.address;
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) { form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }

    const result = await send({
      kind: 'checkout', lang, name: text('name'), phone: text('phone'), delivery: deliver, ...(deliver && { region: text('region'), address: text('address') }), payment, comment: text('comment'), total: due,
      lines: rows.filter((r) => r.ok).map((r) => r.line),
    });
    if (result?.ok) {
      // With the Telegram path the buyer still has to press send, so the cart stays until then.
      onSent();
      if (result.mode === 'api') { keep(rows.filter((r) => r.ok).map((r) => r.line), result); dropDraft(); clear(); }
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  return (
    <>
      <div className="page__head"><h1 className="h2">{c.title} {c.accent}</h1></div>
      <div className="checkout">
        <form className="checkout__form" onSubmit={submit} ref={form} noValidate
          onInput={(e) => { const { name } = e.target as HTMLInputElement; if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest); keepDraft(form.current); const d = Object.fromEntries(new FormData(form.current!)); const to = d.delivery === 'on'; setRegion(String(d.region)); setDeliver(to); setLight(ready(d, to)); }}>
          <section className="checkout__block">
            <h2>{c.contact}</h2>
            <div className="checkout__two">
              <label className="field"><span>{c.name}</span><input name="name" defaultValue={draft.name} maxLength={80} autoComplete="name" aria-invalid={!!errors.name} />{errors.name && <em className="field__error" role="alert">{errors.name}</em>}</label>
              <PhoneField label={c.phone} error={errors.phone} initial={draft.phone} />
            </div>
          </section>
          <section className="checkout__block" hidden={!on('delivery')}>
            <h2>{c.deliver}</h2>
            <label className="option">
              <input type="checkbox" name="delivery" defaultChecked={deliver} />
              <span><b>{c.deliverYes}</b><small>{deliver ? `${DELIVERY.leadDays} ${t.map.leadUnit} + ${days ?? '1–4'} ${t.map.dayUnit}` : c.deliverNo}</small></span>
            </label>
            <div className="checkout__two" hidden={!deliver}>
              <label className="field">
                <span>{c.region}</span>
                <select name="region" defaultValue={region} aria-invalid={!!errors.region} autoComplete="address-level1">
                  <option value="">{c.regionPick}</option>
                  {REGIONS.map((r) => <option key={r.key} value={r.key}>{r.name[lang]}</option>)}
                </select>
                {errors.region && <em className="field__error" role="alert">{errors.region}</em>}
              </label>
              <label className="field"><span>{c.street}</span><input name="address" defaultValue={draft.address} maxLength={200} autoComplete="street-address" placeholder={c.streetHint} aria-invalid={!!errors.address} />{errors.address && <em className="field__error" role="alert">{errors.address}</em>}</label>
            </div>
          </section>
          <fieldset className="checkout__block">
            <legend className="sr">{c.payment}</legend>
            <h2 aria-hidden="true">{c.payment}</h2>
            <div className="options options--2">
              {PAYMENTS.map((p) => (
                <label className="option" key={p.key}>
                  <input type="radio" name="payment" value={p.key} checked={p.key === payment} onChange={() => { setPayment(p.key); if (state.price) reset(); }} />
                  <span><b>{p.name[lang]}</b><small>{p.note[lang]}</small></span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="field"><span>{c.comment} <small>({c.optional})</small></span><textarea name="comment" defaultValue={draft.comment} maxLength={400} /></label>
          <div className="checkout__block">
            {state.error && <p className="field__error" role="alert">{state.error}</p>}
            <button className="btn btn--wide" aria-disabled={state.busy}>{state.busy ? c.sending : `${c.submit} · ${money(due, lang)}`}</button>
            <p className="checkout__legal">{c.agree} <Link href={href(lang, '/oferta')} target="_blank">{c.agreeLink}</Link> {c.agreeEnd}</p>
          </div>
        </form>
        <aside className="checkout__sum show">
          <h2>{c.summary}</h2>
          <Parcel items={[...new Map(rows.filter((r) => r.ok).map((r) => [r.line.id, r.product!])).values()]} state="shelf" light={light} />
          <CartLines />
          <Totals />
          {split && (
            <dl className="totals">
              <div><dt>{c.monthly} × {plan!.months}</dt><dd>≈ {money(split.monthly, lang)}</dd></div>
              <div><dt>{c.withMarkup}</dt><dd>{money(split.total, lang)}</dd></div>
            </dl>
          )}
        </aside>
      </div>
    </>
  );
}
