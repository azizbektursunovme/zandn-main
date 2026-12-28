import Image from 'next/image';
import { ART, type ArtKey } from '@/lib/art';
import { shelfViews } from '@/lib/products';
import type { Product } from '@/lib/types';
import { Shelf } from '../Shelf';

/** The parcel of the shop: seen straight from the front, so whatever goes in simply sinks behind it. */
export function Box({ open, sizes = '200px', eager }: { open?: boolean; sizes?: string; eager?: boolean }) {
  const load = { loading: eager ? 'eager' : 'lazy', fetchPriority: eager ? 'high' : 'auto' } as const;
  return (
    <span className="box" data-open={open || undefined}>
      <Image className="box__lid" src={ART.lid.src} width={ART.lid.w} height={ART.lid.h} sizes={sizes} alt="" {...load} />
      <Image className="box__base" src={ART.box.src} width={ART.box.w} height={ART.box.h} sizes={sizes} alt="" {...load} />
      <b className="logo box__logo" aria-hidden="true">Z<i>&amp;</i>N</b>
    </span>
  );
}

/** One thing on its glass shelf, with the light under it. `of` is an object from lib/art.ts or an item of the shop. */
export function Prop({ of, sizes = '(min-width: 1000px) 30vw, 60vw', lit, eager, children }: { of: ArtKey | Product; sizes?: string; lit?: boolean; eager?: boolean; children?: React.ReactNode }) {
  const pic = typeof of === 'string' ? ART[of] : shelfViews(of)[0];
  const box = of === 'box';
  return (
    <span className="prop" data-art={typeof of === 'string' ? of : undefined} data-lit={lit || undefined} style={{ '--ar': box ? 1.5 : pic.w / pic.h, '--fit': typeof of === 'string' ? 1 : of.fit } as React.CSSProperties}>
      <Shelf />
      <span className="piece">
        {box ? <Box sizes={sizes} eager={eager} /> : <Image src={pic.src} width={pic.w} height={pic.h} sizes={sizes} alt="" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} />}
        {children}
      </span>
    </span>
  );
}
