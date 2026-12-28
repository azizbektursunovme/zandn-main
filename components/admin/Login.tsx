'use client';

import { useState } from 'react';
import { Logo } from '../Logo';
import { Shelf } from '../Shelf';
import { ask } from './state';

export function Login({ ready }: { /** Whether a password has been set on the server. */ ready: boolean }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const enter = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get('password');
    setBusy(true);
    setError('');
    const { ok, data } = await ask('/api/admin/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    if (ok) { window.location.reload(); return; }
    setBusy(false);
    setError(String(data.error));
  };
  return (
    <main className="adm-login">
      <div className="adm-login__sign"><Logo /><span className="prop" data-lit><Shelf /></span></div>
      <form onSubmit={enter}>
        <h1 className="dialog__title">Boshqaruv paneli</h1>
        {ready ? (
          <>
            <input type="text" name="username" autoComplete="username" defaultValue="zandn" hidden readOnly />
            <label className="field"><span>Parol</span><input type="password" name="password" autoComplete="current-password" required autoFocus aria-invalid={error ? true : undefined} /></label>
            {error && <p className="field__error" role="alert">{error}</p>}
            <button type="submit" className="btn btn--wide" disabled={busy}><i className="busy" data-on={busy ? '' : undefined} />Kirish</button>
          </>
        ) : <p>Panel yopiq: serverda parol o‘rnatilmagan. <code>ADMIN_PASSWORD</code> sozlamasiga kamida 10 belgili parol yozing.</p>}
      </form>
    </main>
  );
}
