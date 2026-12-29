import type { Metadata } from 'next';
import { assetPath } from '../../lib/asset-path';
import { areas, knowledgeRoot } from '../../lib/knowledge';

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
      <ul className="profile-list" role="list" style={{ padding: 0, listStyle: 'none' }}>
        <li>
          <h2><a href={assetPath(knowledgeRoot)}>Knowledge World</a></h2>
          <p>A linked map of {topicCount.toLocaleString('en')} topics across {areas.length} areas, from pure maths to GPUs, trading and the history of AI. Use it to find out what exists.</p>
        </li>
        <li>
          <h2><a href={assetPath('/notes/field-manual/')}>Field Manual</a></h2>
          <p>How to do the work: build, train, evaluate and run models, with exercises and checklists.</p>
        </li>
      </ul>
    </main>
  );
}
