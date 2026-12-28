import type { NextConfig } from 'next';
import path from 'node:path';
import retired from './content/retired.json';

const config: NextConfig = {
  // The dev server would otherwise keep writing an AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { root: path.resolve(import.meta.dirname) },
  // Item pages look up at run time which share pictures exist; on a serverless host /public is not beside the code.
  outputFileTracingIncludes: { '/*/mahsulot/*': ['./public/og/*.jpg'] },
  poweredByHeader: false,
  images: {
    // AVIF would save a fifth, but one large cut-out takes seconds to encode: the close-up cannot wait for that.
    formats: ['image/webp'],
    qualities: [75, 82],
    imageSizes: [96, 160, 240, 320, 420],
    deviceSizes: [560, 750, 1080, 1360, 1700],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    // A changed turn of pictures gets a new folder.
    const closed = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'X-Frame-Options', value: 'DENY' }, { key: 'Referrer-Policy', value: 'same-origin' }];
    return [{ source: '/admin', headers: closed }, { source: '/api/admin/:path*', headers: closed }, { source: '/spin/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, immutable' }] }];
  },
  async redirects() {
    // Addresses of the previous site that have a new home; content/retired.json lists its items that are not sold here.
    const moved: [string, string][] = [
      ['/savat', '/buyurtma'], ['/brend/:rest*', '/katalog'], ['/qidiruv/:rest*', '/katalog'],
      ['/kirish', '/aloqa'], ['/profil', '/aloqa'],
      ...retired.map((slug): [string, string] => [`/mahsulot/${slug}`, '/katalog']),
    ];
    return ['', '/ru'].flatMap((lang) => moved.map(([from, to]) => ({ source: lang + from, destination: lang + to, permanent: false })));
  },
};

export default config;
