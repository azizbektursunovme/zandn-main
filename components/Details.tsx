import Link from 'next/link';
import { CONTACT, DELIVERY, href, money } from '@/lib/config';
import { dict } from '@/lib/dict';
import { isForSale } from '@/lib/products';
import { GROUPS } from '@/lib/sections';
import type { Lang, Product } from '@/lib/types';
import { Icon } from './Icon';
import { StageLink } from './stage/StageLink';

/** Below the shelf: the description, the facts and the terms. */
export function Details({ lang, product: p }: { lang: Lang; product: Product }) {
  const t = dict(lang);
  const ru = lang === 'ru';
  const sale = isForSale(p);
  const text = p.text?.[lang] ?? (ru
    ? `${p.name.ru}. ${p.sizes.length ? `Размеры: ${p.sizes.join(', ')}. ` : ''}Привозим под заказ, вернуть можно в течение 14 дней.`
    : `${p.name.uz}. ${p.sizes.length ? `O‘lchamlar: ${p.sizes.join(', ')}. ` : ''}Buyurtma asosida keltiriladi, 14 kun ichida qaytarish mumkin.`);

  return (
    <section className="details" id="tafsilot">
      <div className="details__text">
        <section>
          <h2>{t.product.tabs[0]}</h2>
          <p>{sale ? text : `${p.name[lang]}. ${t.stage.sampleText}`}</p>
        </section>
        <section>
          <h2>{t.product.tabs[1]}</h2>
          <dl className="specs">
            <div><dt>{t.product.category}</dt><dd><StageLink to={`/katalog/${p.group}`}>{GROUPS[p.group][lang]}</StageLink></dd></div>
            {p.country && <div><dt>{t.product.country}</dt><dd>{p.country[lang]}</dd></div>}
            {p.colours.length > 0 && <div><dt>{t.ui.colour}</dt><dd>{p.colours.map((c) => c.name[lang]).join(', ')}</dd></div>}
            {p.sizes.length > 0 && <div><dt>{t.ui.size}</dt><dd>{p.sizes.join(' · ')}</dd></div>}
            {sale && <div><dt>{t.product.sku}</dt><dd>{p.sku}</dd></div>}
            {sale && <div><dt>{t.product.availability}</dt><dd>{p.stock < 1 ? t.ui.soldOut : t.product.availabilityValue}</dd></div>}
          </dl>
        </section>
        {sale && <section>
          <h2>{t.product.tabs[2]}</h2>
          <p>{ru
            ? `Доставка по Узбекистану ${money(DELIVERY.price, lang)}, от ${money(DELIVERY.freeFrom, lang)} бесплатно. Заказ приходит в Узбекистан за ${DELIVERY.leadDays} дней, затем 1–2 рабочих дня по Ташкенту или 2–4 рабочих дня по регионам.`
            : `O‘zbekiston bo‘ylab yetkazish ${money(DELIVERY.price, lang)}, ${money(DELIVERY.freeFrom, lang)}dan yuqori xaridga bepul. Buyurtma O‘zbekistonga ${DELIVERY.leadDays} kunda keladi, keyin Toshkent bo‘ylab 1–2 ish kuni, viloyatlarga 2–4 ish kuni.`}</p>
          <ul className="points">{t.product.points.filter(Boolean).map((x) => <li key={x}><Icon name="check" size={18} />{x}</li>)}</ul>
          <p className="details__links">
            <Link href={href(lang, '/yetkazish')}>{t.footer.delivery}</Link><Link href={href(lang, '/qaytarish')}>{t.footer.returns}</Link>
            <a href={CONTACT.telegramUrl} target="_blank" rel="noopener">{t.product.ask}</a>
          </p>
        </section>}
      </div>
    </section>
  );
}
