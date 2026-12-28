import Link from 'next/link';
import { href } from '@/lib/config';
import { breadcrumbs } from '@/lib/seo';
import type { Lang } from '@/lib/types';
import { JsonLd } from './JsonLd';

/** Visible trail and its BreadcrumbList markup from the same data. */
export function Crumbs({ lang, items }: { lang: Lang; items: [string, string][] }) {
  return (
    <>
      <ol className="crumbs">
        {items.map(([name, path], i) => <li key={path}>{i === items.length - 1 ? <span aria-current="page">{name}</span> : <Link href={href(lang, path)}>{name}</Link>}</li>)}
      </ol>
      <JsonLd data={breadcrumbs(lang, items)} />
    </>
  );
}
