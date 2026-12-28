'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Doc } from '@/content/docs';
import { shown, type Shown } from '@/lib/own';
import type { Lang, Product, ProductImage, StoreFile } from '@/lib/types';

export type Base = { store: Product[]; samples: Product[]; /** Whether the previous store answered. */ reached: boolean; docs: Record<Lang, Record<string, Doc>> };
type Change = (s: StoreFile) => StoreFile;
type Said = { text: string; bad?: boolean; undo?: boolean; key: number } | null;
type Ctx = {
  store: StoreFile; base: Base; list: Shown[]; busy: boolean; canSave: boolean;
  /** Applies a change at once and sends it. False if the server refused it: everything is as before then. */
  save: (change: Change, done?: string) => Promise<boolean>;
  undo: () => void; steps: number; said: Said; say: (text: string, bad?: boolean) => void; hush: () => void;
};

const PanelContext = createContext<Ctx | null>(null);
export const usePanel = () => useContext(PanelContext)!;

/** One request of the panel. A session that has ended leads back to the password. */
export async function ask(url: string, init: RequestInit): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  try {
    const res = await fetch(url, init);
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.status === 401 && !url.endsWith('/session')) { window.location.reload(); }
    return { ok: res.ok, status: res.status, data: res.ok ? data : { error: 'Server javob bermadi. Yana urinib ko‘ring.', ...data } };
  } catch {
    return { ok: false, status: 0, data: { error: 'Internet yo‘qqa o‘xshaydi. O‘zgarish saqlanmadi.' } };
  }
}

export async function upload(blob: Blob): Promise<ProductImage> {
  const { ok, data } = await ask('/api/admin/media', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: blob });
  if (!ok) throw new Error(String(data.error));
  return data as unknown as ProductImage;
}

export function PanelState({ first, base, canSave, children }: { first: StoreFile; base: Base; canSave: boolean; children: React.ReactNode }) {
  const [store, setStore] = useState(first);
  const [waiting, setWaiting] = useState(0);
  const [said, setSaid] = useState<Said>(null);
  const [past, setPast] = useState<StoreFile[]>([]);
  /** What the server has. Changes are sent one after another, each built on the answer to the one before. */
  const kept = useRef(first);
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const count = useRef(0);

  const tell = useCallback((text: string, more?: Partial<NonNullable<Said>>) => setSaid({ text, key: ++count.current, ...more }), []);
  const send = useCallback((change: Change, done: string, back: boolean) => {
    setWaiting((n) => n + 1);
    const run = line.current.then(async () => {
      const before = kept.current;
      const next = change(before);
      setStore(next);
      const { ok, data } = await ask('/api/admin/store', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rev: before.rev, store: next }) });
      setWaiting((n) => n - 1);
      if (!ok) { setStore(before); tell(String(data.error), { bad: true }); return false; }
      kept.current = data.store as StoreFile;
      setStore(kept.current);
      if (!back) setPast((p) => [...p.slice(-29), before]);
      tell(done, { undo: !back });
      return true;
    });
    line.current = run.catch(() => {});
    return run;
  }, [tell]);

  const save = useCallback((change: Change, done = 'Saqlandi') => send(change, done, false), [send]);
  const undo = useCallback(() => {
    const last = past.at(-1);
    if (!last) return;
    setPast((p) => p.slice(0, -1));
    void send(() => last, 'Oldingi holatga qaytdi', true).then((ok) => { if (!ok) setPast((p) => [...p, last]); });
  }, [past, send]);

  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(null), said.bad ? 9000 : 6000);
    return () => clearTimeout(timer);
  }, [said]);
  // Closing the page in the middle of a save would lose it.
  useEffect(() => {
    if (!waiting) return;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', stay);
    return () => window.removeEventListener('beforeunload', stay);
  }, [waiting]);

  const list = useMemo(() => shown(store, base), [store, base]);
  const value = useMemo<Ctx>(() => ({
    store, base, list, busy: waiting > 0, canSave, save, undo, steps: past.length, said, say: (text, bad) => tell(text, { bad }), hush: () => setSaid(null),
  }), [store, base, list, waiting, canSave, save, undo, past.length, said, tell]);
  return <PanelContext.Provider value={value}>{children}</PanelContext.Provider>;
}
