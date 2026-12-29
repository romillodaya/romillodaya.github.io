import type { Metadata } from 'next';
import { assetPath } from '../../../lib/asset-path';
import { areaConnections, areaHref, areas, findTopic, groups, knowledgeRoot, learningPaths } from '../../../lib/knowledge';
import { ConnectionMap } from './connection-map';
import { Explorer } from './explorer';
import styles from './knowledge.module.css';
import { KnownCount, ProgressBackup } from './status-controls';

export const metadata: Metadata = {
  title: 'Knowledge World',
  description: 'A linked map of what there is to know in AI research and the subjects around it.',
  robots: { index: false, follow: false },
};

const topics = areas.flatMap((area) => area.topics);
const resourceCount = new Set(topics.flatMap(({ resources }) => resources.map(({ url }) => url))).size;
const newest = topics.filter(({ added }) => added).sort((a, b) => b.added!.localeCompare(a.added!)).slice(0, 12);

export default function KnowledgeWorldPage() {
  return (
    <main id="main-content" className={`page-shell profile-page ${styles.world}`} tabIndex={-1}>
      <nav className={styles.crumbs} aria-label="Breadcrumb"><a href={assetPath('/notes/')}>Notes</a></nav>
      <header className="page-hero">
        <h1>Knowledge World</h1>
        <p>
          A map of what there is to know, for someone who wants to become a researcher or a principal AI architect.
          {' '}{topics.length.toLocaleString('en')} topics in {areas.length} areas, linked to each other and to {resourceCount.toLocaleString('en')} papers, courses, pages and repositories.
        </p>
        <p>Nobody knows all of it. Start with a path, mark what you know, and treat the rest as a menu.</p>
      </header>

      <Explorer root={assetPath(knowledgeRoot)} areas={areas.map(({ id, title }) => ({ id, title }))} />

      {newest.length > 0 && (
        <section className={styles.section} aria-labelledby="newest">
          <h2 id="newest">Added recently</h2>
          <ul className={styles.chips} role="list">
            {newest.map(({ id, title }) => <li key={id}><a href={findTopic(id).href}>{title}</a></li>)}
          </ul>
        </section>
      )}

      <section className={styles.section} aria-labelledby="paths">
        <h2 id="paths">Paths through it</h2>
        <div className={styles.paths}>
          {learningPaths.map(({ id, title, goal, topics: steps }) => (
            <details key={id} className={styles.path}>
              <summary><strong>{title}</strong><span className={styles.muted}><KnownCount ids={steps} /></span></summary>
              <p>{goal}</p>
              <ol>{steps.map((step) => <li key={step}><a href={findTopic(step).href}>{findTopic(step).topic.title}</a></li>)}</ol>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="areas">
        <h2 id="areas">All areas</h2>
        {groups.map((group) => (
          <div key={group} className={styles.group}>
            <h3>{group}</h3>
            <ul className={styles.areas} role="list">
              {areas.filter((area) => area.group === group).map(({ id, title, intro, topics: members }) => (
                <li key={id}>
                  <a href={areaHref(id)}>
                    <strong>{title}</strong>
                    <span className={styles.clamp}>{intro}</span>
                    <small><KnownCount ids={members.map((topic) => topic.id)} /></small>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className={`${styles.section} ${styles.mapSection}`} aria-labelledby="connections">
        <h2 id="connections">How the areas connect</h2>
        <ConnectionMap nodes={areas.map(({ id, title }) => ({ title, href: areaHref(id) }))} edges={areaConnections()} />
      </section>

      <section className={styles.section} aria-labelledby="progress">
        <h2 id="progress">Your progress</h2>
        <p className={styles.muted}>Saved in this browser only. Download a backup before you clear browser data or change computers.</p>
        <ProgressBackup />
      </section>
    </main>
  );
}
