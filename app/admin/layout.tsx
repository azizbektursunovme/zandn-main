import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter_Tight } from 'next/font/google';
import '../tokens.css';
import '../globals.css';
import '../stage.css';
import '../show.css';
import './admin.css';

const sans = Inter_Tight({ subsets: ['latin', 'cyrillic'], variable: '--font-sans', display: 'swap' });
const logo = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-logo', display: 'swap' });

export const metadata: Metadata = { title: 'Z&N panel', robots: { index: false, follow: false }, icons: { icon: '/favicon.ico', apple: '/apple-touch-icon.png' } };
export const viewport: Viewport = { themeColor: '#2a2122', colorScheme: 'dark', width: 'device-width', initialScale: 1 };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <html lang="uz" className={`${sans.variable} ${logo.variable}`}><body className="adm">{children}</body></html>;
}
