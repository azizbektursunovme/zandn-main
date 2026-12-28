import type { Metadata } from 'next';
import { Design } from '@/components/Design';
import { Voices } from '@/components/Voices';
import type { Lang } from '@/lib/types';

export const metadata: Metadata = { title: 'Dizayn tizimi', robots: { index: false, follow: false } };

/** For the people who work on the shop: every token and every part in one place. */
export default async function DesignPage({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const example = lang === 'ru' ? 'Образец. Здесь появится отзыв настоящего покупателя.' : 'Namuna. Bu yerda haqiqiy xaridorning fikri turadi.';
  return (
    <div className="page page--show" id="dizayn">
      <Design />
      <Voices lang={lang} reviews={[0, 1, 2].map((i) => ({ id: String(i), name: lang === 'ru' ? 'Имя' : 'Ism', city: lang === 'ru' ? 'Город' : 'Shahar', text: example }))} />
    </div>
  );
}
