import { NextResponse, type NextRequest } from 'next/server';

/** Sections of the previous site that have a shelf of their own here; the others lead to the whole catalogue. */
const SECTION: Record<string, string> = { poyabzal: 'poyabzal', sumkalar: 'sumka', aksessuarlar: 'aksessuar' };

/** Uzbek pages have no prefix; internally they live under /uz. */
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();

  // Links of the previous site: ?lang=ru and /katalog?kategoriya=poyabzal&sahifa=2
  const lang = url.searchParams.get('lang');
  if (lang !== null) {
    url.searchParams.delete('lang');
    if (lang === 'ru' && !/^\/ru(\/|$)/.test(url.pathname)) url.pathname = url.pathname === '/' ? '/ru' : `/ru${url.pathname}`;
  }
  const section = url.searchParams.get('kategoriya');
  if (section !== null && /^(\/ru)?\/katalog$/.test(url.pathname)) {
    url.searchParams.delete('kategoriya');
    url.searchParams.delete('sahifa');
    if (SECTION[section]) url.pathname += `/${SECTION[section]}`;
  }
  if (/^\/uz(\/|$)/.test(url.pathname)) url.pathname = url.pathname.slice(3) || '/';
  if (url.href !== request.nextUrl.href) return NextResponse.redirect(url, 308);

  if (/^\/ru(\/|$)/.test(url.pathname)) return NextResponse.next();
  url.pathname = `/uz${url.pathname === '/' ? '' : url.pathname}`;
  return NextResponse.rewrite(url);
}

// Everything except the API, Next's own files and what lies in /public. Any other address must reach a
// page under /uz or /ru: that is what answers it with a proper 404.
export const config = { matcher: ['/((?!api/|_next/|admin$|admin/|media/|products/|samples/|spin/|stage/|og/|icon-|apple-touch-icon|favicon\\.ico|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest).*)'] };
