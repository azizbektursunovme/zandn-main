'use client';

import Image from 'next/image';
import { shelfViews } from '@/lib/products';
import type { Product } from '@/lib/types';
import { Shelf } from '../Shelf';
import { Box } from './Prop';

/** More things than this only crowd the shelf; the list beside it names them all. */
const MOST = 4;

/**
 * What is being bought, on its shelf. While the form is filled in the light under it grows; once the
 * order is ready the things go into the box, and the lid closes when the order has really left.
 */
export function Parcel({ items, state, light = 1 }: { items: Product[]; state: 'shelf' | 'packed' | 'sent'; light?: number }) {
  const shown = items.slice(0, MOST);
  return (
    <div className="parcel" data-state={state} aria-hidden="true" style={{ '--light': light, '--n': shown.length } as React.CSSProperties}>
      <Shelf />
      <span className="parcel__items">
        {shown.map((p, i) => {
          const view = shelfViews(p)[0];
          return <span key={p.id} className="parcel__item" style={{ '--ar': view.w / view.h, '--fit': p.fit, '--i': i } as React.CSSProperties}><Image src={view.src} width={view.w} height={view.h} sizes="(min-width: 1000px) 15vw, 28vw" alt="" loading="eager" /></span>;
        })}
      </span>
      {state !== 'shelf' && <span className="parcel__box"><Box open={state !== 'sent'} sizes="260px" /></span>}
    </div>
  );
}
