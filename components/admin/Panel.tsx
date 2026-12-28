'use client';

import { useState } from 'react';
import type { StoreFile } from '@/lib/types';
import { Icon } from '../Icon';
import { Logo } from '../Logo';
import { BinTab, DropTab, PartsTab, ReviewsTab, ShopTab, TextsTab } from './SiteTabs';
import { ask, PanelState, usePanel, type Base } from './state';
import { ItemsTab } from './Wall';

const TABS = [['items', 'Mahsulotlar', ItemsTab], ['parts', 'Sayt qismlari', PartsTab], ['texts', 'Matnlar', TextsTab], ['shop', 'Do‘kon', ShopTab], ['drop', 'Kolleksiya', DropTab], ['reviews', 'Fikrlar', ReviewsTab], ['bin', 'O‘chirilganlar', BinTab]] as const;

function Frame() {
  const { store, busy, canSave, undo, steps, said, hush } = usePanel();
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('items');
  const Tab = TABS.find(([k]) => k === tab)![2];
  return (
    <>
      <header className="adm-head">
        <span className="adm-head__logo"><Logo /><small>Panel</small></span>
        <nav aria-label="Panel bo‘limlari">{TABS.map(([k, name]) => <button type="button" key={k} aria-current={k === tab ? 'page' : undefined} onClick={() => { setTab(k); window.scrollTo(0, 0); }}>{name}{k === 'bin' && store.trash.length > 0 && <b>{store.trash.length}</b>}</button>)}</nav>
        <div className="adm-head__tools">
          <span className="adm-head__state" role="status">{busy ? 'Saqlanmoqda' : ''}</span>
          <button type="button" className="icon-btn" disabled={!steps || busy} onClick={undo} aria-label="Oxirgi o‘zgarishni qaytarish" title="Oxirgi o‘zgarishni qaytarish"><Icon name="back" /></button>
          <a className="filter-btn" href="/" target="_blank" rel="noopener">Saytni ochish</a>
          <button type="button" className="filter-btn" onClick={() => void ask('/api/admin/session', { method: 'DELETE' }).then(() => window.location.reload())}>Chiqish</button>
        </div>
      </header>
      <main className="adm-main">
        <h1 className="sr">Z&N boshqaruv paneli</h1>
        {!canSave && <p className="adm-warn" role="alert">Doimiy xotira hali ulanmagan. Panelni ko‘rish mumkin, lekin o‘zgarishlar saqlanmaydi.</p>}
        <Tab />
      </main>
      <div className="adm-toast" data-on={said ? '' : undefined} data-bad={said?.bad || undefined} role={said?.bad ? 'alert' : 'status'} key={said?.key ?? 'none'}>
        {said && <><span>{said.text}</span>{said.undo && steps > 0 && <button type="button" onClick={() => { hush(); undo(); }}>Qaytarish</button>}<button type="button" aria-label="Xabarni yopish" onClick={hush}><Icon name="close" size={14} /></button></>}
      </div>
    </>
  );
}

export function Panel({ store, base, canSave }: { store: StoreFile; base: Base; canSave: boolean }) {
  return <PanelState first={store} base={base} canSave={canSave}><Frame /></PanelState>;
}
