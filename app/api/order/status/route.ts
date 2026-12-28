/** What the store's backend may answer, in the order of the steps on the page. */
const STEPS = ['new', 'confirmed', 'checked', 'shipped', 'courier', 'delivered'];

/**
 * How far an order is. With ORDER_STATUS_URL set the store's backend is asked for `?key=`, the secret name the order was sent with;
 * it answers {"status": one of STEPS}. Without it, or without an answer, the page sends the buyer to the operator: nothing is guessed here.
 */
export async function GET(request: Request) {
  const reply = (step: number | null) => Response.json({ step }, { headers: { 'Cache-Control': 'no-store' } });
  const key = new URL(request.url).searchParams.get('key') ?? '';
  if (!process.env.ORDER_STATUS_URL || !/^[\w-]{10,40}$/.test(key)) return reply(null);
  try {
    const url = new URL(process.env.ORDER_STATUS_URL);
    url.searchParams.set('key', key);
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8_000), headers: process.env.ORDER_API_TOKEN ? { Authorization: `Bearer ${process.env.ORDER_API_TOKEN}` } : {} });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const step = STEPS.indexOf(((await res.json()) as { status?: string }).status ?? '');
    return reply(step < 0 ? null : step);
  } catch (error) {
    console.error('Order status:', error instanceof Error ? error.message : error);
    return reply(null);
  }
}
