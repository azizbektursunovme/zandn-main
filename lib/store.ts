import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { ALL_SECTIONS } from './sections';
import { applySite, NO_SETTINGS } from './site';
import { inCloud, readFile } from './storage';
import type { OwnItem, Review, SiteSettings, StoreFile } from './types';

/** Everything the panel manages lives in one file outside the build. Without the file the shop runs on what the code says. */
export const EMPTY: StoreFile = {
  rev: 0, items: [], trash: [], hidden: [], order: {}, settings: { samples: false, store: true }, site: NO_SETTINGS, docs: {}, drop: null, matches: {}, reviews: [], unused: [],
};
/** Cached data of the shop that comes from the file. */
export const TAG = 'store-file';
/** What was read last without an error: a damaged file must not empty the shelves. */
let good = EMPTY;

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** An item with a wrong field stays off the shelf and is named in the log; the others are not touched. */
function checked(raw: Partial<OwnItem> | null, i: number): OwnItem[] {
  const name = `store.json, ${isText(raw?.id) ? raw.id : `item ${i + 1}`}`;
  const wrong = !raw || typeof raw !== 'object' ? 'the whole item'
    : !isText(raw.id) ? 'id' : !isText(raw.slug) ? 'slug' : !isText(raw.name?.uz) ? 'name.uz'
      : !(Number.isFinite(raw.price) && raw.price! > 0) ? 'price' : !isText(raw.group) || !(ALL_SECTIONS as readonly string[]).includes(raw.group) ? 'group'
        : !Array.isArray(raw.images) || !raw.images.length || !raw.images.every((x) => isText(x?.src) && x.w > 0 && x.h > 0) ? 'images' : '';
  if (wrong) { console.error(`${name}: "${wrong}" is missing or wrong, the item is not shown`); return []; }
  const item = raw as OwnItem;
  return [{ ...item, oldPrice: item.oldPrice ?? null, sizes: item.sizes ?? [], colours: item.colours ?? [], stock: Number(item.stock) || 0 }];
}

function checkedDrop(raw: StoreFile['drop'] | undefined): StoreFile['drop'] {
  if (!raw) return null;
  if (!Number.isFinite(Date.parse(raw.at)) || !isText(raw.title?.uz) || !Array.isArray(raw.items) || !raw.items.length) { console.error('store.json, drop: "at", "title.uz" or "items" is missing or wrong, it is not used'); return null; }
  return { at: raw.at, title: { uz: raw.title.uz, ru: raw.title.ru || raw.title.uz }, items: raw.items };
}

const checkedReview = (r: Partial<Review> | null, i: number): Review[] => {
  if (isText(r?.name) && isText(r.text)) return [{ ...r, id: r.id ?? String(i), photo: r.photo && isText(r.photo.src) && r.photo.w > 0 && r.photo.h > 0 ? r.photo : undefined } as Review];
  console.error(`store.json, review ${i + 1}: "name" or "text" is missing, it is not shown`);
  return [];
};

export function parse(text: string): StoreFile {
  const raw = JSON.parse(text.replace(/^\ufeff/, '')) as Partial<StoreFile>;
  const site = (raw.site ?? {}) as Partial<SiteSettings>;
  return {
    rev: raw.rev ?? 0, items: (raw.items ?? []).flatMap(checked), trash: raw.trash ?? [], hidden: raw.hidden ?? [], order: raw.order ?? {},
    settings: { ...EMPTY.settings, ...raw.settings }, site: { ...NO_SETTINGS, ...site, sections: { ...NO_SETTINGS.sections, ...site.sections } }, docs: raw.docs ?? {},
    drop: checkedDrop(raw.drop), matches: raw.matches ?? {}, reviews: (raw.reviews ?? []).flatMap(checkedReview), unused: raw.unused ?? [],
  };
}

/** From the cloud the file is asked for once after every save, not once for every page. If that fails, the page as it was stays in place. */
const fromCloud = unstable_cache(async () => (await readFile())?.text ?? null, ['store-file'], { tags: [TAG], revalidate: 3600 });

/** The file as the shop uses it; its settings are in force from here on. */
export const readStore = cache(async (): Promise<StoreFile> => {
  let store = good;
  if (inCloud) {
    const text = await fromCloud();
    store = text ? parse(text) : EMPTY;
  } else {
    try {
      const found = await readFile();
      store = good = found ? parse(found.text) : EMPTY;
    } catch (error) {
      console.error('store.json is damaged or cannot be read, the last good version stays:', error);
    }
  }
  applySite(store.site);
  return store;
});
