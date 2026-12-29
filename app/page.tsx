import type { Metadata } from 'next';
import { assetPath } from '../lib/asset-path';
import { siteUrl } from '../lib/site-url';
import { Portrait } from './components/portrait';
import { AlertsDrawing, CellsDrawing, RoadDrawing, SearchDrawing, ShuttleDrawing } from './components/work-drawings';
import { identity } from './content/profile';
import styles from './home.module.css';

export const metadata: Metadata = {
  title: { absolute: identity.name },
  description: identity.summary,
  alternates: { canonical: '/' },
};

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: identity.name,
  url: siteUrl.href,
  sameAs: identity.links.map(({ href }) => href),
  jobTitle: 'Machine Learning Engineer',
};

export default function Home() {
  return (
    <main id="main-content" className="page-shell" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }}
      />
      <header className={styles.hero}>
        <div>
          <h1>Hi, I’m {identity.givenName}.</h1>
          <p>I’m a machine learning engineer. I build things that work with sound, video and images, and I like the maths underneath.</p>
          <a className="text-link" href="#work">See what I’ve worked on</a>
        </div>
        <Portrait />
      </header>

      <section id="work" className={styles.work} aria-labelledby="work-title">
        <h2 id="work-title">Things I’ve worked on</h2>

        <article className={styles.feature}>
          <div className={styles.panel}><ShuttleDrawing /></div>
          <div>
            <h3>Following a badminton shuttle in 3D</h3>
            <p>A shuttle leaves the racket fast, then the air stops it almost dead. A normal video shows that flight flat, with no depth.</p>
            <p>I found the shuttle in each frame and used convex optimization to work out its path through the air. It runs live on a small Jetson Nano computer.</p>
          </div>
        </article>

        <div className={styles.grid}>
          <article>
            <div className={styles.panel}><CellsDrawing /></div>
            <h3>Outlining cells in medical images</h3>
            <p>I trained networks to mark cell nuclei, colon tissue and parts of the eye. Some slides were too big for the GPU, so the model read them one window at a time.</p>
            <a className="text-link" href={assetPath('/publications/')}>Read the papers</a>
          </article>
          <article>
            <div className={styles.panel}><AlertsDrawing /></div>
            <h3>Quieter alerts for payment systems</h3>
            <p>One fault can set off many alerts. I grouped the related ones, helped trace them to a cause, and predicted when the system would need more capacity.</p>
          </article>
          <article>
            <div className={styles.panel}><SearchDrawing /></div>
            <h3>When fast search gets it wrong</h3>
            <p>Fast search takes shortcuts, so it sometimes misses the best match and doesn’t tell you. I ran experiments to see when that happens.</p>
            <a className="text-link" href={assetPath('/research/')}>Read the experiments</a>
          </article>
          <article>
            <div className={styles.panel}><RoadDrawing /></div>
            <h3>Finding rough roads with a phone</h3>
            <p>A phone in a moving vehicle feels every bump. I used its motion sensor to group 100-metre stretches of road by how rough they were.</p>
          </article>
        </div>
      </section>
    </main>
  );
}
