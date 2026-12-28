import type { Metadata } from 'next';
import { CONTACT, DELIVERY, href, SITE_URL } from './config';
import { isForSale } from './products';
import { GROUPS, SECTIONS } from './sections';
import { filled } from './site';
import type { Lang, Product } from './types';

export const abs = (path: string) => `${SITE_URL}${path === '/' ? '' : path}`;

/** Title, description, canonical, UZ/RU hreflang and share card for one page. */
export function pageMeta(lang: Lang, path: string, title: string, about: string, opts: { og?: string; index?: boolean; absolute?: boolean } = {}): Metadata {
  const description = filled(about);
  const url = abs(href(lang, path));
  const image = { url: abs(`/og/${opts.og ?? 'home'}.jpg`), width: 1200, height: 630, alt: title };
  return {
    title: opts.absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: url, languages: { uz: abs(href('uz', path)), ru: abs(href('ru', path)), 'x-default': abs(href('uz', path)) } },
    openGraph: { type: 'website', siteName: 'Z&N', title, description, url, locale: lang === 'ru' ? 'ru_RU' : 'uz_UZ', images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
    ...(opts.index === false && { robots: { index: false, follow: true } }),
  };
}

/** "Futbolkalar, jinsilar va shimlar": the sections that have something for sale, so descriptions never promise samples. */
export function onSale(lang: Lang, products: Product[]) {
  const names = SECTIONS.filter((g) => products.some((p) => p.group === g && isForSale(p))).map((g) => GROUPS[g][lang].toLowerCase());
  const last = names.pop() ?? '';
  const text = names.length ? `${names.join(', ')} ${lang === 'ru' ? 'и' : 'va'} ${last}` : last;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const organization = () => ({
  '@context': 'https://schema.org', '@type': 'Organization', '@id': `${SITE_URL}/#organization`, name: 'Z&N', url: SITE_URL, email: CONTACT.email,
  sameAs: [CONTACT.instagramUrl, CONTACT.telegramUrl],
  contactPoint: [{ '@type': 'ContactPoint', telephone: CONTACT.phone.replace(/ /g, ''), contactType: 'customer service', areaServed: 'UZ', availableLanguage: ['uz', 'ru'] }],
});

export const breadcrumbs = (lang: Lang, items: [name: string, path: string][]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(href(lang, path)) })),
});

/** Only for items with a price: a sample is not an offer. */
export const productLd = (lang: Lang, p: Product & { price: number }) => ({
  '@context': 'https://schema.org', '@type': 'Product', name: p.name[lang], sku: p.sku, category: GROUPS[p.group][lang],
  url: abs(href(lang, `/mahsulot/${p.slug}`)), image: p.images.map((i) => abs(i.src)), color: p.colours.map((c) => c.name[lang]).join(', ') || undefined,
  offers: {
    '@type': 'Offer', url: abs(href(lang, `/mahsulot/${p.slug}`)), priceCurrency: 'UZS', price: p.price, itemCondition: 'https://schema.org/NewCondition',
    availability: p.stock > 0 ? 'https://schema.org/BackOrder' : 'https://schema.org/OutOfStock', seller: { '@id': `${SITE_URL}/#organization` },
    shippingDetails: {
      '@type': 'OfferShippingDetails', shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'UZ' },
      shippingRate: { '@type': 'MonetaryAmount', value: p.price >= DELIVERY.freeFrom ? 0 : DELIVERY.price, currency: 'UZS' },
    },
    hasMerchantReturnPolicy: {
      '@type': 'MerchantReturnPolicy', applicableCountry: 'UZ', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: 14,
      returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility', merchantReturnLink: abs(href(lang, '/qaytarish')),
    },
  },
});
