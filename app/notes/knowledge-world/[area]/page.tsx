import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { assetPath } from '../../../../lib/asset-path';
import { areaHref, areas, findTopic, groupScene, knowledgeRoot, linkedFrom, manualHref, manualPages, type Topic } from '../../../../lib/knowledge';
import { areaGraph } from '../../../../lib/knowledge-map';
import { levelLabels, priorityLabels } from '../../../../lib/knowledge-labels';
import { DotMap } from '../../../components/dot-map';
import { reading } from '../../../fonts/reading';
import styles from '../knowledge.module.css';
import { KnownCount, StatusSelect } from '../status-controls';
import { TopicNav } from '../topic-nav';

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
      <p className={styles.what}>{topic.what}</p>
      <p><strong>Why it matters.</strong> {topic.why}</p>
      {topic.deeper && topic.deeper.length > 0 && <ul className={styles.deeper}>{topic.deeper.map((item) => <li key={item}>{item}</li>)}</ul>}
      <p className={styles.tryIt}><strong>Try it</strong> {topic.tryIt}</p>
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
    <main id="main-content" className={`page-shell ${styles.world} ${reading.variable}`} tabIndex={-1} data-scene={groupScene(area.group)}>
      <div className={styles.hero}>
        <div>
          <nav className={styles.crumbs} aria-label="Breadcrumb"><a href={assetPath(knowledgeRoot)}>Knowledge World</a></nav>
          <h1>{area.title}</h1>
          <p className={styles.lede}>{area.intro}</p>
          <TopicLinks label="Start with" ids={area.startWith} />
          {manual && (
            <div className={styles.links}>
              <h4>How to do it, in the Field Manual</h4>
              <ul className={styles.chips} role="list">
                {manual.map(({ title, path }) => <li key={path}><a href={manualHref(path)}>{title}</a></li>)}
              </ul>
            </div>
          )}
        </div>
        <figure className={styles.globe}>
          <DotMap graph={areaGraph(area)} places={area.topics.map(({ id: topic, title }) => ({ title, href: `#${topic}` }))} />
          <figcaption><KnownCount ids={area.topics.map((topic) => topic.id)} />, joined where they link. Must-know topics stand out.</figcaption>
        </figure>
      </div>

      <section className={styles.section} aria-labelledby="evolution">
        <h2 id="evolution">How it evolved</h2>
        <ol className={styles.timeline} role="list" tabIndex={0} aria-label="Timeline, scrolls sideways">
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
          <TopicNav label={`${area.title} topics`} topics={area.topics.map(({ id: topic, title }) => ({ id: topic, title }))} />
          <div>{area.topics.map((topic) => <TopicEntry key={topic.id} topic={topic} />)}</div>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="open">
        <h2 id="open">Open questions</h2>
        <ul className={styles.open}>{area.openQuestions.map((question) => <li key={question}>{question}</li>)}</ul>
        <a className={styles.next} href={areaHref(next.id)} data-tint={groupScene(next.group)}><small>Next area</small>{next.title}</a>
      </section>
    </main>
  );
}
