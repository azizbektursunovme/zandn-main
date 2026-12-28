'use client';

import { useEffect, useState } from 'react';
import { CARD, drawCard, type CardKind } from '@/lib/card';
import { href, money } from '@/lib/config';
import { isForSale } from '@/lib/products';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { useShop, type Share } from './Shop';

function Body({ share }: { share: Share }) {
  const { lang, t } = useShop();
  const s = t.share;
  const [kind, setKind] = useState<CardKind>('post');
  const [made, setMade] = useState<{ kind: CardKind; url: string; file: File } | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const link = window.location.origin + href(lang, share.path);
  const sale = share.items.filter(isForSale);
  const note = sale.length ? money(sale.reduce((sum, p) => sum + p.price, 0), lang) : t.stage.sample;

  useEffect(() => {
    let url = '';
    let gone = false;
    setFailed(false);
    drawCard(kind, share.items, { title: share.title, note, site: 'zandn.uz' }).then((blob) => {
      if (gone) return;
      url = URL.createObjectURL(blob);
      setMade({ kind, url, file: new File([blob], `zandn-${kind}.jpg`, { type: 'image/jpeg' }) });
    }, (error) => { console.error('Share picture:', error); if (!gone) setFailed(true); });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [kind, share, note]);

  const ready = made?.kind === kind ? made : null;
  const can = ready && typeof navigator.canShare === 'function' && navigator.canShare({ files: [ready.file] });
  const [w, h] = CARD[kind];
  return (
    <div className="share">
      <div className="share__card" aria-busy={!ready && !failed} style={{ aspectRatio: `${w} / ${h}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {ready ? <img src={ready.url} width={w} height={h} alt={`${s.picture}: ${share.title}, ${note}`} /> : <p role="status">{failed ? s.failed : s.making}</p>}
      </div>
      <div className="share__tools">
        <h2 className="dialog__title">{s.title}</h2>
        <div className="chips" role="group" aria-label={s.picture}>
          {(['post', 'story'] as const).map((k) => <button type="button" key={k} className="chip" aria-pressed={k === kind} onClick={() => setKind(k)}>{s[k]}</button>)}
        </div>
        {can && <button type="button" className="btn btn--wide" onClick={() => { void navigator.share({ files: [ready.file], text: `${s.text}\n${link}` }).catch(() => {}); }}><Icon name="share" size={18} />{s.send}</button>}
        {ready && <a className={`btn btn--wide${can ? ' btn--line' : ''}`} href={ready.url} download={ready.file.name}><Icon name="save" size={18} />{s.save}</a>}
        <a className="btn btn--wide btn--line" href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(s.text)}`} target="_blank" rel="noopener"><Icon name="telegram" size={18} />Telegram</a>
        <button type="button" className="text-btn" onClick={() => { void navigator.clipboard?.writeText(link).then(() => setCopied(true), () => {}); }}>{copied ? s.copied : s.copy}</button>
      </div>
    </div>
  );
}

/** A picture of the item or the outfit on the lit shelf, ready for a chat or a story. */
export function ShareDialog() {
  const { t, share, openShare } = useShop();
  return (
    <Dialog open={!!share} onClose={() => openShare(null)} className="quick quick--share" label={t.share.title} closeLabel={t.ui.close}>
      {share && <Body key={share.path} share={share} />}
    </Dialog>
  );
}
