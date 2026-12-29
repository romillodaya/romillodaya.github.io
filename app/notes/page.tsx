import type { Metadata } from 'next';
import { assetPath } from '../../lib/asset-path';
import { areas, knowledgeRoot } from '../../lib/knowledge';
import { worldGraph } from '../../lib/knowledge-map';
import { DotFigure } from '../components/dot-figure';
import styles from '../writing/writing.module.css';

export const metadata: Metadata = {
  title: 'Notes',
  description: 'Working notes on machine learning research.',
  robots: { index: false, follow: false },
};

const topicCount = areas.reduce((sum, { topics }) => sum + topics.length, 0);

export default function NotesPage() {
  return (
    <main id="main-content" className="page-shell profile-page" tabIndex={-1}>
      <header className="page-hero"><h1>Notes</h1></header>
      <ul className={styles.list} role="list">
        <li className={styles.card} data-tint="world" data-hover>
          <DotFigure shape={worldGraph()} className={styles.cardFigure} onlyOnHover />
          <h3><a href={assetPath(knowledgeRoot)}>Knowledge World</a></h3>
          <p>A linked map of {topicCount.toLocaleString('en')} topics in {areas.length} areas, from pure maths to GPUs, trading and the history of AI. Use it to find out what exists.</p>
        </li>
        <li className={styles.card} data-tint="loop" data-hover>
          <DotFigure shape="loop" className={styles.cardFigure} onlyOnHover />
          <h3><a href={assetPath('/notes/field-manual/')}>Field Manual</a></h3>
          <p>How to do the work: build, train, evaluate and run models, with exercises and checklists.</p>
        </li>
      </ul>
    </main>
  );
}
