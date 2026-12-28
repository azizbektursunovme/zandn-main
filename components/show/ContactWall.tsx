'use client';

import type { ArtKey } from '@/lib/art';
import { CONTACT } from '@/lib/config';
import { useShop } from '../Shop';
import { Prop } from './Prop';

/** Every way to reach the shop stands on a shelf and answers when it is touched: the phone rings, the plane takes off. */
export function ContactWall({ title, intro }: { title: string; intro: string }) {
  const { t } = useShop();
  const ways: [ArtKey, string, string, string][] = [
    ['plane', 'Telegram', `@${CONTACT.telegram}`, CONTACT.telegramUrl],
    ['phone', t.checkout.phone, CONTACT.phone, CONTACT.phoneHref],
    ['camera', 'Instagram', `@${CONTACT.instagram}`, CONTACT.instagramUrl],
    ['mobile', t.checkout.phone, CONTACT.phone2, CONTACT.phone2Href],
    ['letter', 'Email', CONTACT.email, `mailto:${CONTACT.email}`],
  ];
  return (
    <section className="ways show">
      <div className="ways__head"><h1 className="h2">{title}</h1><p>{intro}</p></div>
      <ul className="rack">
        {ways.filter(([, , , to]) => to && to !== 'mailto:').map(([art, name, text, to], i) => (
          <li key={text} style={{ '--i': i } as React.CSSProperties}>
            <a className="rack__link" href={to} {...(to.startsWith('http') && { target: '_blank', rel: 'noopener' })}>
              <Prop of={art} sizes="(min-width: 1000px) 16vw, 42vw" eager />
              <b>{name}</b><span>{text}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
