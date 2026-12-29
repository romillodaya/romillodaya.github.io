import type { Metadata } from 'next';
import { assetPath } from '../lib/asset-path';
import { siteUrl } from '../lib/site-url';
import { posts } from '../lib/writing';
import { DotStory, type Step } from './components/dot-story';
import { identity } from './content/profile';
import { PostList } from './writing/post-list';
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

const steps: readonly Step[] = [
  { shape: 'wave', label: 'Start' },
  { shape: 'speech', label: 'Text to speech' },
  { shape: 'badminton', label: 'Badminton in 3D' },
  { shape: 'cells', label: 'Medical images' },
  { shape: 'alerts', label: 'Quieter alerts' },
  { shape: 'search', label: 'Fast search' },
  { shape: 'road', label: 'Rough roads' },
];

export default function Home() {
  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }}
      />
      <DotStory steps={steps}>
        <header id="wave" className={styles.hero} data-step>
          <h1>I’m {identity.givenName}. I build machine learning for sound, video and images.</h1>
          <div className={styles.actions}>
            <a className="primary-link" href="#projects">See my projects</a>
            <a className="secondary-link" href={`mailto:${identity.email}`}>Email me</a>
          </div>
        </header>

        <section id="projects" aria-label="Projects">
          <article id="speech" className={styles.step} data-step>
            <h2>Teaching models to speak</h2>
            <p>This is what I’m working on now. A text-to-speech model turns written words into a voice, and I train and fine-tune models that do it.</p>
            <p>One sentence can be said in many ways, so the model has to find a rhythm and a tone as well as the right sounds.</p>
          </article>
          <article id="badminton" className={styles.step} data-step>
            <h2>Following a badminton shuttle in 3D</h2>
            <p>A shuttle leaves the racket fast, then the air stops it almost dead. A normal video shows that flight flat, with no depth.</p>
            <p>I found the shuttle in each frame and used convex optimization to work out its path through the air. It runs live on a small Jetson Nano computer.</p>
          </article>
          <article id="cells" className={styles.step} data-step>
            <h2>Outlining cells in medical images</h2>
            <p>I trained networks to mark cell nuclei, colon tissue and parts of the eye. Some slides were too big for the GPU, so the model read them one window at a time.</p>
            <a className="secondary-link" href={assetPath('/publications/')}>Read the papers</a>
          </article>
          <article id="alerts" className={styles.step} data-step>
            <h2>Quieter alerts for payment systems</h2>
            <p>One fault can set off many alerts. I grouped the related ones, helped trace them to a cause, and predicted when the system would need more capacity.</p>
          </article>
          <article id="search" className={styles.step} data-step>
            <h2>When fast search gets it wrong</h2>
            <p>Fast search takes shortcuts, so it sometimes misses the best match and doesn’t tell you. Here it stops at the orange point, although the circled one is better.</p>
            <p>I ran experiments to see when that happens.</p>
            <a className="secondary-link" href={assetPath('/research/')}>Read the experiments</a>
          </article>
          <article id="road" className={styles.step} data-step>
            <h2>Finding rough roads with a phone</h2>
            <p>A phone in a moving vehicle feels every bump. I used its motion sensor to group 100-metre stretches of road by how rough they were.</p>
          </article>
        </section>
      </DotStory>
      {posts.length > 0 && (
        <section className={`page-shell ${styles.writing}`} aria-labelledby="writing-title">
          <h2 id="writing-title">Writing</h2>
          <PostList posts={posts.slice(0, 3)} />
        </section>
      )}
    </main>
  );
}
