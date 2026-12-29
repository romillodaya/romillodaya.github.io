import type { Metadata } from 'next';
import { assetPath } from '../../../lib/asset-path';
import { areaConnections, areaHref, areas, findTopic, groups, groupScene, knowledgeRoot, learningPaths } from '../../../lib/knowledge';
import { worldGraph } from '../../../lib/knowledge-map';
import { DotMap } from '../../components/dot-map';
import { ConnectionMap } from './connection-map';
import { Explorer } from './explorer';
import styles from './knowledge.module.css';
import { KnownBar, KnownCount, ProgressBackup } from './status-controls';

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
    <main id="main-content" className={`page-shell ${styles.world}`} tabIndex={-1} data-scene="world">
      <Explorer
        root={assetPath(knowledgeRoot)}
        areas={areas.map(({ id, title }) => ({ id, title }))}
        intro={(
          <header>
            <h1>Knowledge World</h1>
            <p className={styles.lede}>
              {topics.length.toLocaleString('en')} topics in {areas.length} areas, linked to each other and to {resourceCount.toLocaleString('en')} papers, courses, pages and repositories.
              {' '}Nobody knows all of it. Pick a path, mark what you know, and wander.
            </p>
          </header>
        )}
        map={(
          <figure className={styles.globe}>
            <DotMap graph={worldGraph()} places={areas.map(({ id, title }) => ({ title, href: areaHref(id) }))} />
            <figcaption>Each cluster is an area, with one dot per topic and must-know topics in orange. <span className={styles.pointer}>Point at one to see its name.</span></figcaption>
          </figure>
        )}
      />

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
              <summary><strong>{title}</strong><span className={styles.muted}><KnownCount ids={steps} /></span><KnownBar ids={steps} /></summary>
              <p>{goal}</p>
              <ol>{steps.map((step) => <li key={step}><a href={findTopic(step).href}>{findTopic(step).topic.title}</a></li>)}</ol>
            </details>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="areas">
        <h2 id="areas">All areas</h2>
        {groups.map((group) => (
          <div key={group} className={styles.group} data-tint={groupScene(group)}>
            <h3>{group}</h3>
            <ul className={styles.areas} role="list">
              {areas.filter((area) => area.group === group).map(({ id, title, intro, topics: members }) => (
                <li key={id}>
                  <a href={areaHref(id)}>
                    <strong>{title}</strong>
                    <span className={styles.clamp}>{intro}</span>
                    <small><KnownCount ids={members.map((topic) => topic.id)} /><KnownBar ids={members.map((topic) => topic.id)} /></small>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className={`${styles.section} ${styles.mapSection}`} aria-labelledby="connections">
        <h2 id="connections">How the areas connect</h2>
        <ConnectionMap nodes={areas.map(({ id, title, group }) => ({ title, href: areaHref(id), scene: groupScene(group) }))} edges={areaConnections()} />
      </section>

      <section className={styles.section} aria-labelledby="progress">
        <h2 id="progress">Your progress</h2>
        <p className={styles.muted}>Saved in this browser only. Download a backup before you clear browser data or change computers.</p>
        <ProgressBackup />
      </section>
    </main>
  );
}
