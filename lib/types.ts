import type { Doc } from '@/content/docs';

export type Lang = 'uz' | 'ru';
export type L10n = Record<Lang, string>;

export type ProductImage = {
  src: string;
  w: number;
  h: number;
  /** `studio`: prepared for the shelf from the store's photo. `photo`: a crop of that photo, shown only while there is no other picture. */
  kind?: 'studio' | 'photo';
};

/** One full turn of the item as numbered pictures: `${base}/00.webp` … `at` is their left, top, width and height as parts of the still picture. */
export type Spin = { base: string; count: number; w: number; h: number; at: number[]; /** The still picture it belongs to. Without it that is the first one. */ still?: string };

export type Colour = { name: L10n; hex: string };

export type GroupKey = 'poyabzal' | 'futbolka' | 'polo' | 'koylak' | 'kurtka' | 'svitshot' | 'jinsi' | 'shim' | 'sumka' | 'aksessuar';

export type Product = {
  id: string;
  sku: string;
  slug: string;
  name: L10n;
  /** `null` only for samples: they show how a shelf looks and cannot be ordered. */
  price: number | null;
  oldPrice: number | null;
  /** The first picture stands on the shelf. */
  images: ProductImage[];
  /** Pictures from the same listing that show the model in another colour. */
  otherColours: ProductImage[];
  sizes: string[];
  colours: Colour[];
  stock: number;
  group: GroupKey;
  /** `store`: the live zandn.uz catalogue. `own`: from data/store.json. `sample`: fills a shelf until a real item takes it. */
  source: 'store' | 'own' | 'sample';
  /** How much of the shelf the item takes, 0–1. */
  fit: number;
  /** Country of manufacture, as stated in the store. */
  country?: L10n;
  text?: L10n;
  spin?: Spin;
  /** Ids chosen by hand to go with this item. */
  goes?: string[];
};

export type CartLine = { id: string; size: string | null; colour: string | null; qty: number };

export type OrderInput = {
  kind: 'checkout' | 'oneclick';
  lang: Lang;
  name: string;
  phone: string;
  /** The buyer wants it brought to the door. Only then region and address are needed. */
  delivery?: boolean;
  region?: string;
  address?: string;
  payment?: string;
  comment?: string;
  /** The sum on the button. The order stops if the store's own sum is another one. */
  total?: number;
  /** One per opened form: lets the store's API drop a repeated order. */
  key?: string;
  lines: CartLine[];
};

export type OrderResult =
  | { ok: true; mode: 'api'; number: string | null; total: number }
  | { ok: true; mode: 'telegram'; /** The order for the operator, as it stands and with a wish for delivery. */ text: string; delivered: string; delivery: boolean; total: number }
  | { ok: false; error: string; /** The item that stopped the order. */ id?: string; /** The sum that is valid now. */ total?: number };

/** An order sent from this browser, kept there so that the buyer finds it again. `key` is the secret name of the order in the store's API. */
export type OrderRecord = { key: string; at: number; number: string | null; total: number; mode: 'api' | 'telegram'; items: { id: string; name: L10n; size: string | null; qty: number }[] };

/* data/store.json */

export type OwnItem = {
  id: string;
  slug: string;
  name: L10n;
  text?: L10n;
  price: number;
  oldPrice: number | null;
  group: GroupKey;
  sizes: string[];
  /** Keys of COLOURS in lib/colours.ts */
  colours: string[];
  stock: number;
  images: ProductImage[];
  fit?: number;
  country?: L10n;
  hidden?: boolean;
  spin?: Spin;
  otherColours?: ProductImage[];
};

/** What the panel changes about the site itself. An empty value leaves what the code says. */
export type SiteSettings = {
  /** Keys of SITE_PARTS in lib/site.ts */
  off: string[];
  sections: { order: GroupKey[]; off: GroupKey[]; names: Partial<Record<GroupKey, Partial<L10n>>> };
  contact: Partial<Record<'phone' | 'phone2' | 'telegram' | 'instagram' | 'email', string>>;
  delivery: { price?: number; freeFrom?: number; leadDays?: string };
  payOff: string[];
  /** By the keys of SITE_TEXTS */
  texts: Record<string, Partial<L10n>>;
};

export type StoreFile = {
  /** Grows with every save: two open panels cannot overwrite each other. */
  rev: number;
  /** An item with the id of a store item takes its place. */
  items: OwnItem[];
  /** Deleted items, newest first. */
  trash: { at: string; item: OwnItem }[];
  /** Store and sample items taken off the shelves. */
  hidden: string[];
  /** Ids in shelf order, per section. The first one also stands for its section on the first wall. */
  order: Partial<Record<GroupKey, string[]>>;
  /** `store`: whether items of the previous store are read at all. */
  settings: { samples: boolean; store: boolean };
  site: SiteSettings;
  /** Rewritten text pages, whole, by language and address. */
  docs: Partial<Record<Lang, Record<string, Doc>>>;
  /** Uploaded pictures and turns nothing uses any more, deleted a week later. */
  unused: { src: string; at: string }[];
  /** A collection that opens at a set time. Until then its items are neither shown nor sold. */
  drop: { at: string; title: L10n; items: string[] } | null;
  /** Which items go together, by id. Without an entry lib/match.ts chooses by section and colour. */
  matches: Record<string, string[]>;
  /** Written by real buyers only; without any the shop shows no reviews at all. */
  reviews: Review[];
};

export type Review = { id: string; name: string; text: string; city?: string; /** 2026-12-25 */ date?: string; /** Id of the item it is about. */ product?: string; photo?: ProductImage; hidden?: boolean };

export type Drop = { at: number; title: L10n; items: Product[] };
