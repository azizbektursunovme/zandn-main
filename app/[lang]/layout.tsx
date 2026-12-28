import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter_Tight } from 'next/font/google';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { Shop } from '@/components/Shop';
import { Stage } from '@/components/stage/Stage';
import { getDrop, getProducts } from '@/lib/catalog';
import { on } from '@/lib/site';
import { readStore } from '@/lib/store';
import { SITE_URL } from '@/lib/config';
import { dict } from '@/lib/dict';
import { SET_HOUR } from '@/lib/light';
import { organization } from '@/lib/seo';
import type { Lang } from '@/lib/types';
import '../tokens.css';
import '../globals.css';
import '../stage.css';
import '../show.css';
import '../more.css';

const sans = Inter_Tight({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const logo = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-logo', display: 'swap', preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { template: '%s | Z&N', default: 'Z&N' },
  // The same property as the running store, so Search Console keeps its access after the move.
  verification: { google: '8AH7vVFb6rNgCNkDJXasYGmg2x4mXAXtB_uPEs9LsLU' },
  icons: { icon: [{ url: '/favicon.ico', sizes: 'any' }, { url: '/icon-192.png', type: 'image/png', sizes: '192x192' }], apple: '/apple-touch-icon.png' },
};
export const viewport: Viewport = { themeColor: '#2a2122', colorScheme: 'dark', width: 'device-width', initialScale: 1 };
export const revalidate = 300;
export const generateStaticParams = () => [{ lang: 'uz' }, { lang: 'ru' }];

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang: raw } = await params;
  if (raw !== 'uz' && raw !== 'ru') notFound();
  const lang: Lang = raw;
  // First of all: the settings of the panel are in force from here on.
  const { site } = await readStore();
  const [products, drop] = await Promise.all([getProducts(), getDrop()]);
  return (
    <html lang={lang} className={`${sans.variable} ${logo.variable}`} data-scroll-behavior="smooth" style={on('night') ? undefined : { '--night': 0, '--low': 0 } as React.CSSProperties} suppressHydrationWarning>
      <body>
        {/* Before the first picture: the light of the wall depends on the hour. */}
        <script dangerouslySetInnerHTML={{ __html: SET_HOUR }} />
        <Link className="skip" href="#asosiy" replace>{dict(lang).skip}</Link>
        <Shop lang={lang} products={products} drop={drop} site={site}><Stage>{children}</Stage></Shop>
        <JsonLd data={organization()} />
      </body>
    </html>
  );
}
