import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Crumbs } from '@/components/Crumbs';
import { DeliveryMap } from '@/components/DeliveryMap';
import { Icon } from '@/components/Icon';
import { ContactWall } from '@/components/show/ContactWall';
import { Journey } from '@/components/show/Journey';
import { Route } from '@/components/show/Route';
import { SizeFinder } from '@/components/show/SizeFinder';
import { Voices } from '@/components/Voices';
import { DOC_SLUGS, type Block } from '@/content/docs';
import { getReviews } from '@/lib/catalog';
import { glue } from '@/lib/config';
import { dict } from '@/lib/dict';
import { getDoc } from '@/lib/pages';
import { pageMeta } from '@/lib/seo';
import { on } from '@/lib/site';
import type { Lang } from '@/lib/types';

type Props = { params: Promise<{ lang: Lang; rest: string[] }> };

export const generateStaticParams = () => DOC_SLUGS.map((slug) => ({ rest: [slug] }));

/** Text pages; any other address ends here as a 404. */
const find = async (lang: Lang, rest: string[]) => (rest.length === 1 ? getDoc(lang, rest[0]) : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, rest } = await params;
  const doc = await find(lang, rest);
  return doc ? pageMeta(lang, `/${rest[0]}`, rest[0] === 'haqida' ? dict(lang).nav.about : `${doc.title} ${doc.accent}`, doc.description) : { robots: { index: false } };
}

function Section({ block: b }: { block: Block }) {
  return (
    <section id={b.id}>
      <h2>{b.h}</h2>
      {b.p?.map((x) => <p key={x}>{glue(x)}</p>)}
      {b.steps && <ol>{b.steps.map(([h, x]) => <li key={h}><div><b>{h}</b>{x}</div></li>)}</ol>}
      {(b.yes ?? b.no) && <ul className="plain">{(b.yes ?? b.no)!.map((x) => <li key={x}><Icon name={b.yes ? 'check' : 'close'} size={17} />{x}</li>)}</ul>}
      {b.table && (
        <div className="doc__table" tabIndex={0} role="region" aria-label={b.h}>
          <table>
            <thead><tr>{b.table.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{b.table.rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{glue(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {b.faq?.map(([q, a]) => <details key={q}><summary>{q}<Icon name="plus" size={18} /></summary><p>{glue(a)}</p></details>)}
    </section>
  );
}

/** Some pages open with a scene of their own; what the scene shows is left out of the text below it. */
export default async function DocPage({ params }: Props) {
  const { lang, rest: [slug, ...more] } = await params;
  const doc = await find(lang, [slug, ...more]);
  if (!doc) notFound();
  const t = dict(lang);
  const title = `${doc.title} ${doc.accent}`;
  const crumbs = <Crumbs lang={lang} items={[[t.ui.home, '/'], [slug === 'haqida' ? t.nav.about : slug === 'aloqa' ? t.nav.contact : title, `/${slug}`]]} />;
  const way = doc.blocks.find((b) => b.steps);
  const text = (blocks: Block[]) => <div className="doc__body doc__body--wide">{blocks.map((b) => <Section key={b.h} block={b} />)}</div>;

  if (slug === 'haqida') return <div className="page page--show">{crumbs}<Journey doc={doc} /><Voices lang={lang} reviews={await getReviews()} /></div>;
  if (slug === 'aloqa') return <div className="page page--show">{crumbs}<ContactWall title={title} intro={doc.intro} />{text(doc.blocks)}</div>;
  if (slug === 'yetkazish') return <div className="page page--show">{crumbs}{on('xarita') ? <DeliveryMap as="h1" title={title} intro={t.map.text} /> : <header className="page__head"><h1 className="h2">{title}</h1><p className="doc__intro">{doc.intro}</p></header>}{way && <Route title={way.h} steps={way.steps!} />}{text(doc.blocks.filter((b) => b !== way))}</div>;
  if (slug === 'olcham-jadvali') return <div className="page page--show">{crumbs}<SizeFinder title={title} intro={doc.intro} tables={doc.blocks.filter((b) => b.table)} />{text(doc.blocks)}</div>;
  if (slug === 'qaytarish') {
    return (
      <div className="page page--show">
        {crumbs}
        <header className="days show">
          <h1 className="h2">{title}</h1>
          <p>{doc.intro}</p>
          <ol aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <li key={i} style={{ '--i': i } as React.CSSProperties}><b>{i + 1}</b><i className="shelf__lit" /></li>)}</ol>
        </header>
        {way && <Route title={way.h} steps={way.steps!} />}
        {text(doc.blocks.filter((b) => b !== way))}
      </div>
    );
  }
  return (
    <div className="page">
      {crumbs}
      <div className="doc">
        <header><h1 className="h2">{title}</h1><p className="doc__intro">{doc.intro}</p></header>
        <div className="doc__body">{doc.blocks.map((b) => <Section key={b.h} block={b} />)}</div>
      </div>
    </div>
  );
}
