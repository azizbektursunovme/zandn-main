import { getProducts } from '@/lib/catalog';
import { instalment, money, PAYMENTS, REGIONS } from '@/lib/config';
import { isForSale, type ForSale } from '@/lib/products';
import { on } from '@/lib/site';
import { readStore } from '@/lib/store';
import type { Lang, OrderInput, OrderResult } from '@/lib/types';

const reply = (body: OrderResult, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, max).toWellFormed() : '');
const line = (v: unknown, max: number) => text(typeof v === 'string' ? v.replace(/\s+/g, ' ') : v, max);

/**
 * Prices are taken from the live catalogue here, never from the browser.
 * With ORDER_API_URL set the order goes to the store's backend; until then the buyer
 * gets the finished text to send to the store's operator in Telegram.
 */
export async function POST(request: Request) {
  let input: OrderInput;
  try { input = await request.json(); } catch { return reply({ ok: false, error: 'network' }, 400); }

  // The panel decides which ways to pay there are.
  try { await readStore(); } catch (error) { console.error('Order refused, the settings are out of reach:', error); return reply({ ok: false, error: 'network' }, 503); }

  const lang: Lang = input?.lang === 'ru' ? 'ru' : 'uz';
  const full = input?.kind === 'checkout';
  const delivery = input?.delivery === true && on('delivery');
  const name = line(input?.name, 80);
  const phone = text(input?.phone, 20).replace(/\D/g, '');
  const address = line(input?.address, 200);
  const comment = text(input?.comment, 400);
  const region = REGIONS.find((r) => r.key === input?.region);
  const payment = PAYMENTS.find((p) => p.key === input?.payment);

  if (name.length < 2) return reply({ ok: false, error: 'name' }, 422);
  if (phone.length !== 9) return reply({ ok: false, error: 'phone' }, 422);
  if (full && delivery && !region) return reply({ ok: false, error: 'region' }, 422);
  if (full && delivery && address.length < 5) return reply({ ok: false, error: 'address' }, 422);
  if (full && !payment) return reply({ ok: false, error: 'network' }, 422);
  if (!Array.isArray(input.lines) || !input.lines.length || input.lines.length > 50) return reply({ ok: false, error: 'cart' }, 422);

  let products;
  try { products = await getProducts(); } catch (error) { console.error('Order refused, the catalogue is out of reach:', error); return reply({ ok: false, error: 'network' }, 503); }

  const items: { product: ForSale; qty: number; size: string | null; colour: string | null }[] = [];
  const taken = new Map<string, number>();
  for (const line of input.lines) {
    const product = products.filter(isForSale).find((p) => p.id === line?.id);
    const qty = Number(line?.qty);
    if (!product || !Number.isInteger(qty) || qty < 1 || qty > 10) return reply({ ok: false, error: 'cart' }, 409);
    const all = (taken.get(product.id) ?? 0) + qty;
    taken.set(product.id, all);
    if (all > product.stock || (product.sizes.length && !product.sizes.includes(line.size ?? ''))) return reply({ ok: false, error: 'cart', id: product.id }, 409);
    const colour = product.colours.find((c) => c.name.uz === line.colour)?.name.uz ?? null;
    items.push({ product, qty, size: product.sizes.length ? line.size : null, colour });
  }
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0);
  const plan = payment?.months ? instalment(subtotal, payment.months, payment.markup!) : null;
  const due = plan?.total ?? subtotal;
  // The page can be older than the price: the buyer has to agree to the new sum first.
  if (typeof input.total === 'number' && input.total !== due) return reply({ ok: false, error: 'price', total: due }, 409);

  if (process.env.ORDER_API_URL) {
    try {
      const res = await fetch(process.env.ORDER_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(process.env.ORDER_API_TOKEN && { Authorization: `Bearer ${process.env.ORDER_API_TOKEN}` }) },
        body: JSON.stringify({
          key: text(input.key, 40), kind: full ? 'checkout' : 'oneclick', fullName: name, phone: `998${phone}`, delivery, ...(delivery && { region: region?.name.uz, address }), comment, payment: payment?.key, subtotal,
          ...(plan && { instalment: { months: payment!.months, markup: payment!.markup, total: plan.total, monthly: plan.monthly } }),
          items: items.map((i) => ({ productId: i.product.id, quantity: i.qty, size: i.size, color: i.colour, price: i.product.price })),
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json().catch(() => ({}))) as { number?: string | number; id?: string | number };
      const number = data.number ?? data.id;
      return reply({ ok: true, mode: 'api', number: number === undefined ? null : String(number), total: due });
    } catch (error) {
      console.error('Order API failed:', error instanceof Error ? error.message : error);
      return reply({ ok: false, error: 'network' }, 502);
    }
  }

  const ru = lang === 'ru';
  const write = (deliver: boolean) => [
    ru ? 'Здравствуйте! Хочу оформить заказ на zandn.uz:' : 'Assalomu alaykum! zandn.uz dan buyurtma bermoqchiman:',
    '',
    ...items.map((i) => `• ${i.product.name[lang]} (${i.product.sku})${i.size ? `, ${ru ? 'размер' : 'o‘lcham'} ${i.size}` : ''}, ${i.qty} ${ru ? 'шт.' : 'dona'}: ${money(i.product.price * i.qty, lang)}`),
    '',
    `${ru ? 'Итого' : 'Jami'}: ${money(subtotal, lang)}`,
    ...(payment ? [`${ru ? 'Оплата' : 'To‘lov'}: ${payment.name[lang]}${plan ? ru ? ` (до ${money(plan.monthly, lang)} в месяц, всего ${money(plan.total, lang)})` : ` (oyiga ${money(plan.monthly, lang)}gacha, jami ${money(plan.total, lang)})` : ''}`] : []),
    ...(deliver ? [ru ? 'Нужна доставка' : 'Yetkazib berish ham kerak'] : []),
    '',
    `${ru ? 'Имя' : 'Ism'}: ${name}`,
    `${ru ? 'Телефон' : 'Telefon'}: +998 ${phone.slice(0, 2)} ${phone.slice(2, 5)} ${phone.slice(5, 7)} ${phone.slice(7)}`,
    ...(deliver && region ? [`${ru ? 'Адрес' : 'Manzil'}: ${region.name[lang]}, ${address}`] : []),
    ...(comment ? [`${ru ? 'Комментарий' : 'Izoh'}: ${comment}`] : []),
  ].join('\n').replace(/\u00a0/g, ' ');

  return reply({ ok: true, mode: 'telegram', text: write(false), delivered: write(true), delivery, total: due });
}
