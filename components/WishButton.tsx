'use client';

import type { Product } from '@/lib/types';
import { Icon } from './Icon';
import { useShop } from './Shop';

export function WishButton({ product }: { product: Product }) {
  const { lang, t, wish, toggleWish } = useShop();
  const on = wish.includes(product.id);
  return (
    <button type="button" className="icon-btn icon-btn--line wish" aria-pressed={on} aria-label={`${t.ui.fav}: ${product.name[lang]}`} onClick={(e) => { toggleWish(product.id); if (!on) e.currentTarget.querySelector('.wish__ring')!.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 620, easing: 'ease-out' }); }}>
      <i className="wish__ring" aria-hidden="true" />
      <Icon name="heart" fill={on} />
    </button>
  );
}
