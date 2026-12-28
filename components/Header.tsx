'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { CONTACT, href } from '@/lib/config';
import type { ArtKey } from '@/lib/art';
import { covers, wallPath, type WallKey } from '@/lib/products';
import { GROUPS, SECTIONS } from '@/lib/sections';
import { on } from '@/lib/site';
import type { Lang } from '@/lib/types';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { Logo } from './Logo';
import { useShop } from './Shop';
import { Prop } from './show/Prop';
import { StageLink } from './stage/StageLink';

function LangSwitch({ to }: { to: string }) {
  const { lang, t } = useShop();
  return (
    <div className="lang" role="group" aria-label={t.ui.language}>
      {(['uz', 'ru'] as Lang[]).map((l) => (
        <Link key={l} href={href(l, to)} hrefLang={l} lang={l} aria-current={l === lang ? 'true' : undefined} prefetch={false} scroll={false}>{l.toUpperCase()}</Link>
      ))}
    </div>
  );
}

/** `back` is the wall behind the open item: the first link then leads back to it. `at` is the path on screen, `query` its filter. */
export function Header({ back, at, query }: { back: WallKey | null; at: string; query: string }) {
  const { lang, t, count, open, panel, products, wish } = useShop();
  const pages: [string, string, ArtKey][] = [['/buyurtma', t.nav.order, 'box'], ...(on('haqida') ? [['/haqida', t.nav.about, 'cloth'] satisfies [string, string, ArtKey]] : []), ['/aloqa', t.nav.contact, 'phone']];
  const [shoe] = covers(products);
  const saved = products.find((p) => p.id === wish[0]);
  const close = () => open(null);
  const backName = back === 'all' ? t.nav.catalog : back === 'wish' ? t.wish.title : back && back !== 'home' ? GROUPS[back][lang] : '';

  // Goods and text must not run through the logo and the links once they scroll under them.
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const look = () => { bar.current?.toggleAttribute('data-scrolled', window.scrollY > 8); };
    look();
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, []);

  return (
    <header className="header" ref={bar}>
      <StageLink to="/" className="header__logo" aria-label={`Z&N, ${t.ui.home}`}><Logo /></StageLink>
      <nav className="nav" aria-label={t.ui.menu}>
        {back
          ? <StageLink to={wallPath(back)} className="nav__back"><Icon name="left" size={16} /><span>{backName}</span></StageLink>
          : <StageLink to="/katalog" aria-current={at === '/katalog' ? 'page' : undefined} data-on={at === '/' || at.startsWith('/katalog') || undefined}>{t.nav.catalog}</StageLink>}
        {pages.map(([to, label]) => <Link key={to} href={href(lang, to)} aria-current={to === at ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <div className="header__tools">
        {on('search') && <button type="button" className="icon-btn" aria-label={t.ui.search} onClick={() => open('search')}><Icon name="search" /></button>}
        {on('wish') && <StageLink to="/sevimli" className="icon-btn header__wish" aria-label={`${t.ui.wishlist}: ${wish.length}`}><Icon name="heart" fill={wish.length > 0} /></StageLink>}
        <button type="button" className="icon-btn header__cart" onClick={() => open('cart')} aria-label={`${t.ui.cart}: ${count}`}>
          <span data-cart-icon><Icon name="bag" /></span>
          {count > 0 && <b key={count}>{count}</b>}
        </button>
        <LangSwitch to={at + query} />
        <button type="button" className="icon-btn header__burger" aria-label={t.ui.openMenu} onClick={() => open('menu')}><Icon name="menu" /></button>
      </div>

      <Dialog open={panel === 'menu'} onClose={close} className="menu" label={t.ui.menu} closeLabel={t.ui.close}>
        <nav className="menu__main">
          <StageLink to="/katalog" onClick={close}>{t.nav.catalog}{shoe && <Prop of={shoe} sizes="110px" />}</StageLink>
          {pages.map(([to, label, art]) => <Link key={to} href={href(lang, to)} onClick={close}>{label}<Prop of={art} sizes="110px" /></Link>)}
          {on('obraz') && <Link href={href(lang, '/obraz')} onClick={close}>{t.outfit.build}<Icon name="shuffle" size={30} /></Link>}
          {on('wish') && <StageLink to="/sevimli" onClick={close}>{t.wish.title}{saved ? <Prop of={saved} sizes="110px" /> : <Icon name="heart" size={30} />}</StageLink>}
        </nav>
        <div className="chips">
          {SECTIONS.filter((g) => products.some((p) => p.group === g)).map((g) => <StageLink key={g} className="chip" to={wallPath(g)} onClick={close}>{GROUPS[g][lang]}</StageLink>)}
        </div>
        <div className="menu__foot">
          <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
          <a href={CONTACT.telegramUrl} target="_blank" rel="noopener">Telegram: @{CONTACT.telegram}</a>
          <LangSwitch to={at + query} />
        </div>
      </Dialog>
    </header>
  );
}
