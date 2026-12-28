'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { href, money } from '@/lib/config';
import { goesWith, partOf } from '@/lib/match';
import { itemPath } from '@/lib/products';
import { on } from '@/lib/site';
import type { Product } from '@/lib/types';
import { useShop } from '../Shop';
import { Prop } from '../show/Prop';
import { StageLink } from './StageLink';

/** Two or three things that go with the open item, and the way to try them on together. */
export function Goes({ product }: { product: Product }) {
  const { lang, t, products } = useShop();
  const items = useMemo(() => goesWith(products, product), [products, product]);
  if (!items.length || !on('goes')) return null;
  const worn = [product, ...items].flatMap((p) => { const part = partOf(p); return part ? [`${part}=${p.id}`] : []; });
  return (
    <section className="goes" aria-labelledby="goes">
      <h2 id="goes">{t.stage.goes}</h2>
      <ul>
        {items.map((p) => (
          <li key={p.id}>
            <StageLink className="rack__link" to={itemPath(p)}>
              <Prop of={p} sizes="(min-width: 1000px) 76px, 26vw" />
              <span className="goes__text"><b>{p.name[lang]}</b><small>{p.price === null ? t.stage.sample : money(p.price, lang)}</small></span>
            </StageLink>
          </li>
        ))}
      </ul>
      {on('obraz') && partOf(product) && <Link className="goes__all" href={`${href(lang, '/obraz')}?${worn.join('&')}`}>{t.outfit.build}</Link>}
    </section>
  );
}
