import 'server-only';
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

/** The panel has one password, ADMIN_PASSWORD. Without it, or with a short one, nobody gets in. */
const PASSWORD = process.env.ADMIN_PASSWORD ?? '';
export const MIN_PASSWORD = 10;
export const hasPassword = PASSWORD.length >= MIN_PASSWORD;

const COOKIE = 'zn-panel';
const DAYS = 14;

/** Sessions are signed with a key made from the password: a new password ends all of them. */
let made: Buffer | undefined;
const key = () => (made ??= scryptSync(PASSWORD, 'zandn-panel-session', 32));
const sign = (body: string) => createHmac('sha256', key()).update(body).digest('base64url');
const same = (a: string, b: string) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export const isRight = (password: string) => hasPassword && same(password, PASSWORD);

export async function signIn() {
  const body = `${Date.now() + DAYS * 86_400_000}.${randomBytes(9).toString('base64url')}`;
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: DAYS * 86_400 });
}
export const signOut = async () => { (await cookies()).delete(COOKIE); };

export async function isSignedIn() {
  if (!hasPassword) return false;
  const [until, salt, mark] = ((await cookies()).get(COOKIE)?.value ?? '').split('.');
  return !!mark && Number(until) > Date.now() && same(mark, sign(`${until}.${salt}`));
}

const no = (error: string, status: number, more?: HeadersInit) => Response.json({ error }, { status, headers: { 'Cache-Control': 'no-store', ...more } });

/** Another site must not be able to press buttons here with the owner's session. */
export function foreign(request: Request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  let from: string | null = null;
  try { from = origin && new URL(origin).host; } catch { /* "null" */ }
  return !from || from !== host ? no('Bu so‘rov boshqa saytdan kelgan.', 403) : null;
}

/** For every route of the panel: an answer that ends the request, or nothing. */
export async function guard(request: Request) {
  return foreign(request) ?? ((await isSignedIn()) ? null : no('Qaytadan kiring.', 401));
}

/* Wrong passwords, counted per address and altogether. The numbers live in the memory of one server, so the password itself has to be long. */
const WINDOW = 15 * 60_000;
const tries = new Map<string, number[]>();
const recent = (who: string) => (tries.get(who) ?? []).filter((t) => t > Date.now() - WINDOW);

export function tooMany(request: Request) {
  const who = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? '-';
  if (recent(who).length < 8 && recent('*').length < 200) return { who, stop: null };
  return { who, stop: no('Ko‘p marta noto‘g‘ri kiritildi. 15 daqiqadan so‘ng urinib ko‘ring.', 429, { 'Retry-After': '900' }) };
}
export function failed(who: string) {
  if (tries.size > 5000) tries.clear();
  for (const k of [who, '*']) tries.set(k, [...recent(k), Date.now()]);
}
