import type { Metadata } from 'next';
import { getProducts } from '@/lib/catalog';
import { onSale, pageMeta } from '@/lib/seo';
import type { Lang } from '@/lib/types';

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  const what = onSale(lang, await getProducts());
  return lang === 'ru'
    ? pageMeta(lang, '/', 'Z&N: мужская одежда под заказ с доставкой по Узбекистану', `${what} под заказ. Приходят в Узбекистан за 7–14 дней, перед отправкой пришлём фото, вернуть можно в течение 14 дней.`, { absolute: true })
    : pageMeta(lang, '/', 'Z&N: buyurtma asosida erkaklar kiyimi, O‘zbekiston bo‘ylab yetkazish', `${what} buyurtma asosida. O‘zbekistonga 7–14 kunda keladi, jo‘natishdan oldin suratini yuboramiz, 14 kun ichida qaytarish mumkin.`, { absolute: true });
}

/** The first wall is drawn by the Stage in the layout. */
export default function Home() {
  return null;
}
