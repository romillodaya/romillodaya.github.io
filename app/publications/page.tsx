import type { Metadata } from 'next';
import { PublicationAuthors } from '../components/publication-authors';
import { awards, identity, publications } from '../content/profile';
import { formatBibtex } from './bibtex';
import { CopyCitation } from './copy-citation';

export const metadata: Metadata = {
  title: 'Publications',
  description: `${identity.name}’s papers on nuclei segmentation and colorectal tissue segmentation, with BibTeX citations and challenge placings.`,
  alternates: { canonical: '/publications/' },
};

const scholar = identity.links.find(link => link.icon === 'scholar');

export default function PublicationsPage() {
  return (
    <main id="main-content" className="page-shell profile-page" tabIndex={-1}>
      <header className="page-hero">
        <h1>Publications</h1>
        {scholar && <a className="text-link" href={scholar.href}>{scholar.name}</a>}
      </header>
      <div className="profile-section">
        <ul className="profile-list" role="list">
          {publications.map(publication => {
            const bibtex = formatBibtex(publication);

            return (
              <li key={publication.citationKey} className="profile-entry">
                <h2>{publication.title}</h2>
                <p><PublicationAuthors publication={publication} /></p>
                <p>
                  <em>{publication.venue}</em>
                  {publication.volume && `, ${publication.volume}`}
                  {publication.issue && `(${publication.issue})`}
                  {publication.part && `, ${publication.part}`}
                  {publication.series && `, ${publication.series}`}
                  {', '}{publication.year}, pp. {publication.pages}.
                </p>
                <p>{publication.note}</p>
                <details className="citation">
                  <summary>Cite<span className="visually-hidden"> {publication.title}</span></summary>
                  <CopyCitation bibtex={bibtex} />
                  <pre><code>{bibtex}</code></pre>
                </details>
              </li>
            );
          })}
        </ul>
      </div>
      <section className="profile-section" aria-labelledby="challenges">
        <h2 id="challenges">Challenges</h2>
        <ul className="profile-list" role="list">
          {awards.map(({ placement, event, venue }) => (
            <li key={event}>
              <h3>{event}</h3>
              <p>{placement} · {venue}</p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
