'use client';

import { CONTACT } from '@/lib/config';
import { dict } from '@/lib/dict';

/** Shown when the store's catalogue cannot be read at all, so the layout itself has nothing to draw. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const lang = typeof window !== 'undefined' && /^\/ru(\/|$)/.test(window.location.pathname) ? 'ru' : 'uz';
  const t = dict(lang);
  return (
    <html lang={lang}>
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#2f2627', color: '#f7f0ea', font: '17px/1.5 system-ui, sans-serif' }}>
        <main style={{ padding: 24, maxWidth: 460 }}>
          <h1 style={{ fontSize: 34, letterSpacing: '-.03em', lineHeight: 1.1 }}>{t.errors.load}</h1>
          <p>{t.errors.loadText}</p>
          <p><button type="button" onClick={reset} style={{ font: 'inherit', fontWeight: 600, background: '#f2e8e0', color: '#281e1f', border: 0, borderRadius: 99, padding: '14px 26px' }}>{t.errors.retry}</button></p>
          <p><a href={CONTACT.telegramUrl} style={{ color: 'inherit' }}>Telegram: @{CONTACT.telegram}</a><br /><a href={CONTACT.phoneHref} style={{ color: 'inherit' }}>{CONTACT.phone}</a></p>
        </main>
      </body>
    </html>
  );
}
