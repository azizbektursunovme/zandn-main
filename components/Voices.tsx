import Image from 'next/image';
import { dict } from '@/lib/dict';
import type { Lang, Review } from '@/lib/types';

/** Notes of real buyers on the wall. Without any there is no section at all. */
export function Voices({ lang, reviews, title }: { lang: Lang; reviews: Review[]; title?: string }) {
  const t = dict(lang).reviews;
  if (!reviews.length) return null;
  return (
    <section className="voices" aria-label={title ?? t.title}>
      <h2 className="h2">{title ?? t.title}</h2>
      <ul>
        {reviews.map((r, i) => (
          <li key={r.id} style={{ '--i': i % 3 } as React.CSSProperties}>
            <figure>
              {r.photo && <Image src={r.photo.src} width={r.photo.w} height={r.photo.h} sizes="(min-width: 1000px) 26vw, 80vw" alt={`${t.photo}: ${r.name}`} />}
              <blockquote>{r.text}</blockquote>
              <figcaption><b>{r.name}</b>{[r.city, r.date?.split('-').reverse().join('.')].filter(Boolean).join(', ')}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
