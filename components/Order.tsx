'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { telegram } from '@/lib/ask';
import { CONTACT, glue, href, money } from '@/lib/config';
import { on } from '@/lib/site';
import type { CartLine, OrderInput, OrderResult } from '@/lib/types';
import { Icon } from './Icon';
import { useShop } from './Shop';
import { StageLink } from './stage/StageLink';

type State = { busy: boolean; error: string; result: OrderResult | null; /** The store's sum, when it differs from the one on the page. */ price?: number };
const IDLE: State = { busy: false, error: '', result: null };

export function useOrder() {
  const { lang, t, products, keepOrder } = useShop();
  const [state, setState] = useState<State>(IDLE);
  const [key] = useState(() => (typeof crypto !== 'undefined' && crypto.getRandomValues ? [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('') : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`));
  async function send(input: OrderInput): Promise<OrderResult | null> {
    if (state.busy) return null;
    setState((s) => ({ ...s, busy: true, error: '', result: null }));
    try {
      const res = await fetch('/api/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...input, key }), signal: AbortSignal.timeout(20_000) });
      const result = (await res.json()) as OrderResult;
      if (!result.ok) {
        const messages = t.checkout.errors as Record<string, string>;
        const gone = result.id && products.find((p) => p.id === result.id);
        const error = gone ? `${gone.name[lang]}: ${messages.gone}` : result.error === 'price' && result.total ? `${messages.price} ${money(result.total, lang)}.` : messages[result.error] ?? messages.network;
        setState({ busy: false, error, result: null, price: result.error === 'price' ? result.total : undefined });
        return null;
      }
      setState({ busy: false, error: '', result });
      return result;
    } catch {
      setState({ busy: false, error: t.checkout.errors.network, result: null });
      return null;
    }
  }
  /** Writes the order down on this device, for the page with the buyer's own orders. */
  const keep = (lines: CartLine[], result: Extract<OrderResult, { ok: true }>) => keepOrder({
    key, at: Date.now(), number: result.mode === 'api' ? result.number : null, total: result.total, mode: result.mode,
    items: lines.flatMap((l) => { const p = products.find((x) => x.id === l.id); return p ? [{ id: p.id, name: p.name, size: l.size, qty: l.qty }] : []; }),
  });
  return { state, send, keep, reset: () => setState(IDLE) };
}

/** Says "accepted" only when the store's API took the order; otherwise the buyer still has to send it. */
export function OrderDone({ result, compact, onBack, onEdit, onSend }: { result: Extract<OrderResult, { ok: true }>; compact?: boolean; onBack?: () => void; onEdit: () => void; /** The buyer goes to Telegram with the text. */ onSend?: () => void }) {
  const { lang, t } = useShop();
  const title = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);
  const [deliver, setDeliver] = useState(result.mode === 'telegram' && result.delivery);
  const c = t.checkout;
  const H = compact ? 'h2' : 'h1';
  // The form is gone: the reader has to land on what replaced it.
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    if (compact) return;
    const before = document.title;
    document.title = `${title.current?.textContent} | Z&N`;
    return () => { document.title = before; };
  }, [compact]);
  if (result.mode === 'api') {
    return (
      <div className={`done${compact ? ' done--compact' : ''}`}>
        <H className="h2" ref={title} tabIndex={-1}>{c.doneTitle} {c.doneAccent}</H>
        <p>{c.doneText}</p>
        {result.number && <p>{c.number}: <b className="done__number">{result.number}</b></p>}
        <p>{t.cart.total}: <b className="price">{money(result.total, lang)}</b></p>
        <div className="row"><StageLink className="btn" to="/" onClick={onBack}>{c.back}</StageLink>{on('holat') && <Link className="btn btn--line" href={href(lang, '/buyurtmalarim')} onClick={onBack}>{t.orders.title}</Link>}</div>
      </div>
    );
  }
  const text = deliver ? result.delivered : result.text;
  return (
    <div className={`done${compact ? ' done--compact' : ''}`}>
      <H className="h2" ref={title} tabIndex={-1}>{c.tgTitle} {c.tgAccent}</H>
      <p>{c.tgText}</p>
      <pre className="done__text">{glue(text)}</pre>
      {on('delivery') && <button type="button" className="switch" aria-pressed={deliver} onClick={() => { setDeliver(!deliver); setCopied(false); }}><i><Icon name={deliver ? 'check' : 'plus'} size={16} /></i>{c.deliver}</button>}
      <div className="row">
        <a className="btn" href={telegram(text)} target="_blank" rel="noopener noreferrer" onClick={onSend}>{c.tgSend}</a>
        <button type="button" className="btn btn--line" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => {})}>{copied ? c.tgCopied : c.tgCopy}</button>
        <button type="button" className="text-btn" onClick={onEdit}>{c.edit}</button>
      </div>
      <p className="done__call">{c.tgCall}: <a href={CONTACT.phoneHref}>{CONTACT.phone}</a></p>
    </div>
  );
}
