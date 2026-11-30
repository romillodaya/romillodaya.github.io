import type { Metadata } from 'next';
import { assetPath } from '../lib/asset-path';
import { siteUrl } from '../lib/site-url';
import { Scribble } from './components/design-elements';
import { HnswLayers } from './components/hnsw-layers';
import { PublicationAuthors } from './components/publication-authors';
import { SocialLinks } from './components/social-links';
import { cvPdfPath, education, experience, identity, publications, researchProjects } from './content/profile';

export const metadata: Metadata = {
  title: { absolute: identity.name },
  description: `${identity.name} studies multilevel solvers on data graphs and error indicators for approximate search.`,
  alternates: { canonical: '/' },
};

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: identity.name,
  url: siteUrl.href,
  sameAs: identity.links.map(({ href }) => href),
  alumniOf: education.map(({ institution }) => ({
    '@type': 'CollegeOrUniversity',
    name: institution,
  })),
  jobTitle: 'Machine Learning Scientist',
};

export default function Home() {
  const [masters] = education;

  return (
    <main id="main-content" className="page-shell" tabIndex={-1}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }}
      />
      <header className="portfolio-hero">
        <div className="hero-copy">
          <h1>{identity.givenName} <span>{identity.familyName}<Scribble /></span></h1>
          <p className="hero-lead">I work on numerical methods for machine learning, studying multilevel solvers on data graphs and error signals for approximate search.</p>
          <p className="hero-description">I’m applying to PhD programs starting in Fall 2027. I earned an {masters.degree} (CGPA {masters.cgpa}).</p>
          <div className="hero-actions">
            <a className="primary-link" href={assetPath(cvPdfPath)} download>Download CV (PDF)</a>
            <a className="text-link" href={assetPath('/research/')}>Research</a>
          </div>
          <SocialLinks />
        </div>
        <HnswLayers />
      </header>

      <section className="home-section" aria-labelledby="current-research">
        <h2 id="current-research">Current research</h2>
        <div className="research-previews">
          {researchProjects.map(({ slug, question, preview }) => (
            <article className="research-preview" key={slug}>
              <h3>{question}</h3>
              <p>{preview.summary}</p>
              <p className="research-preview-result">{preview.result}</p>
              <a className="text-link" href={assetPath(`/research/#${slug}`)}>{preview.linkLabel}</a>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section" aria-labelledby="selected-publications">
        <h2 id="selected-publications">Selected publications</h2>
        <ul className="home-publications" role="list">
          {publications.map((publication) => (
            <li key={publication.title}>
              <h3>{publication.title}</h3>
              <p><PublicationAuthors publication={publication} /></p>
              <p><em>{publication.venue}</em> · {publication.year}</p>
            </li>
          ))}
        </ul>
        <a className="text-link" href={assetPath('/publications/')}>View publications</a>
      </section>

      <section className="home-section" aria-labelledby="experience">
        <h2 id="experience">Experience</h2>
        <ol className="home-timeline" role="list">
          {experience.map(({ role, organization, period }) => (
            <li key={organization}>
              <h3>{organization}</h3>
              <p>{role}</p>
              <p>{period}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
