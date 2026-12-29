import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { assetPath } from '../../../../lib/asset-path';
import { areaHref, areas, findTopic, knowledgeRoot, linkedFrom, manualHref, manualPages, type Topic } from '../../../../lib/knowledge';
import { levelLabels, priorityLabels } from '../../../../lib/knowledge-labels';
import styles from '../knowledge.module.css';
import { KnownCount, StatusSelect } from '../status-controls';

type Props = { params: Promise<{ area: string }> };

const resourceLabels: Record<string, string> = {
  wikipedia: 'Wikipedia', paper: 'Paper', code: 'Code', course: 'Course', video: 'Video',
  book: 'Book', article: 'Article', docs: 'Docs', dataset: 'Dataset', demo: 'Demo',
};

export const dynamicParams = false;
export const generateStaticParams = () => areas.map(({ id }) => ({ area: id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { area: id } = await params;
  const area = areas.find((item) => item.id === id);
  return area ? { title: area.title, description: area.intro, robots: { index: false, follow: false } } : {};
}

function TopicLinks({ label, ids }: { label: string; ids: string[] }) {
  if (!ids.length) return null;
  return (
    <div className={styles.links}>
      <h4>{label}</h4>
      <ul className={styles.chips} role="list">
        {ids.map((id) => <li key={id}><a href={findTopic(id).href}>{findTopic(id).topic.title}</a></li>)}
      </ul>
    </div>
  );
}

function TopicEntry({ topic }: { topic: Topic }) {
  return (
    <article id={topic.id} className={styles.topic} aria-labelledby={`${topic.id}-title`}>
      <header>
        <div>
          <h3 id={`${topic.id}-title`}><a href={`#${topic.id}`}>{topic.title}</a></h3>
          <p className={styles.meta}>
            <span data-priority={topic.priority}>{priorityLabels[topic.priority]}</span> · {levelLabels[topic.level]}
            {topic.year && ` · ${topic.year}`}
          </p>
        </div>
        <StatusSelect id={topic.id} title={topic.title} />
      </header>
      <p>{topic.what}</p>
      <p><strong>Why it matters.</strong> {topic.why}</p>
      {topic.deeper && topic.deeper.length > 0 && <ul className={styles.deeper}>{topic.deeper.map((item) => <li key={item}>{item}</li>)}</ul>}
      <p><strong>Try it.</strong> {topic.tryIt}</p>
      <div className={styles.links}>
        <h4>Read and watch</h4>
        <ul className={styles.resources} role="list">
          {topic.resources.map(({ title, url, type }) => (
            <li key={url}><a href={url} target="_blank" rel="noreferrer">{title}<span className="visually-hidden"> (opens in a new tab)</span></a> <small>{resourceLabels[type]}</small></li>
          ))}
        </ul>
      </div>
      <TopicLinks label="Connects to" ids={topic.links} />
      <TopicLinks label="Also mentioned by" ids={linkedFrom(topic)} />
    </article>
  );
}

export default async function AreaPage({ params }: Props) {
  const { area: id } = await params;
  const index = areas.findIndex((item) => item.id === id);
  if (index < 0) notFound();
  const area = areas[index];
  const next = areas[(index + 1) % areas.length];
  const manual = manualPages[area.id];

  return (
    <main id="main-content" className={`page-shell profile-page ${styles.world}`} tabIndex={-1}>
      <nav className={styles.crumbs} aria-label="Breadcrumb">
        <a href={assetPath('/notes/')}>Notes</a> / <a href={assetPath(knowledgeRoot)}>Knowledge World</a>
      </nav>
      <header className="page-hero">
        <h1>{area.title}</h1>
        <p>{area.intro}</p>
        <p><KnownCount ids={area.topics.map((topic) => topic.id)} /></p>
      </header>

      <TopicLinks label="Start with" ids={area.startWith} />
      {manual && (
        <div className={styles.links}>
          <h4>How to do it, in the Field Manual</h4>
          <ul className={styles.chips} role="list">
            {manual.map(({ title, path }) => <li key={path}><a href={manualHref(path)}>{title}</a></li>)}
          </ul>
        </div>
      )}

      <section className={styles.section} aria-labelledby="evolution">
        <h2 id="evolution">How it evolved</h2>
        <ol className={styles.timeline} role="list">
          {area.evolution.map(({ year, event, why, topic }) => (
            <li key={`${year}-${event}`}>
              <span className={styles.year}>{year}</span>
              <div>
                <strong>{topic ? <a href={findTopic(topic).href}>{event}</a> : event}</strong>
                <p>{why}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="topics">
        <h2 id="topics">Topics</h2>
        <div className={styles.columns}>
          <nav className={styles.contents} aria-label={`${area.title} topics`}>
            <ul role="list">{area.topics.map((topic) => <li key={topic.id}><a href={`#${topic.id}`}>{topic.title}</a></li>)}</ul>
          </nav>
          <div>{area.topics.map((topic) => <TopicEntry key={topic.id} topic={topic} />)}</div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="open">
        <h2 id="open">Open questions</h2>
        <ul className={styles.open}>{area.openQuestions.map((question) => <li key={question}>{question}</li>)}</ul>
        <p><a className="text-link" href={areaHref(next.id)}>Next area: {next.title}</a></p>
      </section>
    </main>
  );
}
