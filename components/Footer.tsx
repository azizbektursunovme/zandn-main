'use client';

import Link from 'next/link';
import { CONTACT, href } from '@/lib/config';
import { wallPath } from '@/lib/products';
import { GROUPS, SECTIONS } from '@/lib/sections';
import { on } from '@/lib/site';
import { Logo } from './Logo';
import { useShop } from './Shop';
import { StageLink } from './stage/StageLink';

const EXTERNAL = { target: '_blank', rel: 'noopener' };

/** Small links in the lower corners of the first wall, which fills the window exactly. */
export function HomeLinks() {
  const { lang, t } = useShop();
  return (
    <div className="corners">
      <p><a href={CONTACT.telegramUrl} {...EXTERNAL}>Telegram</a><a href={CONTACT.instagramUrl} {...EXTERNAL}>Instagram</a><a href={CONTACT.phoneHref}>{CONTACT.phone}</a></p>
      <p><Link href={href(lang, '/yetkazish')}>{t.footer.delivery}</Link><Link href={href(lang, '/qaytarish')}>{t.footer.returns}</Link><Link href={href(lang, '/oferta')}>{t.footer.offer}</Link></p>
    </div>
  );
}

export function Footer() {
  const { lang, t, products } = useShop();
  const f = t.footer;
  const page = (to: string, name: string) => <li><Link href={href(lang, to)}>{name}</Link></li>;
  return (
    <footer className="footer">
      <div className="footer__grid">
        <div className="footer__brand"><Logo /><p>{f.blurb}</p></div>
        <nav aria-label={f.shop}>
          <h2>{f.shop}</h2>
          <ul className="footer__two">{SECTIONS.filter((g) => products.some((p) => p.group === g)).map((g) => <li key={g}><StageLink to={wallPath(g)}>{GROUPS[g][lang]}</StageLink></li>)}{on('obraz') && page('/obraz', t.outfit.build)}</ul>
        </nav>
        <nav aria-label={f.help}>
          <h2>{f.help}</h2>
          <ul>
            {on('holat') && page('/buyurtmalarim', t.orders.footer)}
            {page('/yetkazish', f.delivery)}{page('/qaytarish', f.returns)}{on('olcham') && page('/olcham-jadvali', f.sizes)}{page('/aloqa#savollar', f.faq)}
          </ul>
        </nav>
        <div>
          <h2>{f.contact}</h2>
          <ul>
            <li><a href={CONTACT.phoneHref}>{CONTACT.phone}</a></li>
            {CONTACT.phone2 && <li><a href={CONTACT.phone2Href}>{CONTACT.phone2}</a></li>}
            <li><a href={CONTACT.telegramUrl} {...EXTERNAL}>Telegram: @{CONTACT.telegram}</a></li>
            <li><a href={CONTACT.instagramUrl} {...EXTERNAL}>Instagram: @{CONTACT.instagram}</a></li>
          </ul>
        </div>
      </div>
      <div className="footer__end">
        <p>© 2026 Z&amp;N. {f.rights}</p>
        <p>Payme, Click, Uzcard, Humo</p>
        <p><Link href={href(lang, '/maxfiylik')}>{f.privacy}</Link><Link href={href(lang, '/oferta')}>{f.offer}</Link></p>
      </div>
    </footer>
  );
}
