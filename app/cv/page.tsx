import type { Metadata } from 'next';
import { assetPath } from '../../lib/asset-path';
import { PublicationAuthors } from '../components/publication-authors';
import {
  awards, cvPdfPath, education, experience, identity, publications, researchInterests, researchProjects, skills,
} from '../content/profile';
import styles from './cv.module.css';

export const metadata: Metadata = {
  title: 'Academic CV',
  description: `Read or download ${identity.name}’s academic CV, with his education, numerical-methods research, publications, and industry experience.`,
  alternates: { canonical: '/cv/' },
};

const contactLinks = [
  { name: identity.email, href: `mailto:${identity.email}` },
  { name: new URL(identity.website).hostname, href: identity.website },
  ...['github', 'scholar', 'linkedin'].flatMap(icon => identity.links.filter(link => link.icon === icon)),
];

export default function CVPage() {
  return (
    <main id="main-content" className={`page-shell ${styles.page}`} tabIndex={-1}>
      <header className={styles.heading}>
        <div>
          <h1>{identity.name}</h1>
          <p className={styles.contacts}>
            {contactLinks.map(({ name, href }, index) => (
              <span key={name}>
                <a href={href}>{name}</a>
                {index < contactLinks.length - 1 && <span aria-hidden="true">•</span>}
              </span>
            ))}
          </p>
        </div>
        <a className={`primary-link ${styles.download}`} href={assetPath(cvPdfPath)} download>
          Download CV (PDF)
        </a>
      </header>

      <section className={styles.section} aria-labelledby="research-interests">
        <h2 id="research-interests">Research interests</h2>
        <p>{researchInterests.cvFocus}</p>
        <ul className={styles.bullets}>
          {researchInterests.directions.map(({ title }) => <li key={title}>{title}</li>)}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="education">
        <h2 id="education">Education</h2>
        <ul className={styles.entries} role="list">
          {education.map(({ degree, institution, location, period, cgpa, cvBullets }) => (
            <li key={degree}>
              <div className={styles.entryHeading}>
                <h3>{degree}</h3>
                <p>{period}</p>
              </div>
              <p className={styles.institution}>{institution}, {location}</p>
              <p><strong>CGPA {cgpa}</strong></p>
              <ul className={styles.bullets}>
                {cvBullets.map(bullet => <li key={bullet}>{bullet}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="research-experience">
        <h2 id="research-experience">Research experience</h2>
        <ul className={styles.entries} role="list">
          {researchProjects.map(({ slug, title, cvBullets }) => (
            <li key={slug}>
              <h3>{title}</h3>
              <ul className={styles.bullets}>
                {cvBullets.map(bullet => <li key={bullet}>{bullet}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="publications">
        <h2 id="publications">Publications</h2>
        <ul className={styles.entries} role="list">
          {publications.map(publication => {
            const { citationKey, title, venue, volume, issue, part, series, year, pages } = publication;

            return (
              <li key={citationKey}>
                <p>
                  <PublicationAuthors publication={publication} />. “{title}.” <em>{venue}</em>
                  {volume && `, ${volume}`}{issue && `(${issue})`}{part && `, ${part}`}{series && `, ${series}`},
                  {' '}{year}, pp. {pages}.
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="industry-experience">
        <h2 id="industry-experience">Industry experience</h2>
        <ul className={styles.entries} role="list">
          {experience.map(({ role, organization, location, period, cvBullets }) => (
            <li key={organization}>
              <div className={styles.entryHeading}>
                <h3>{role}, {organization}</h3>
                <p>{period}</p>
              </div>
              {location && <p className={styles.institution}>{location}</p>}
              <ul className={styles.bullets}>
                {cvBullets.map(bullet => <li key={bullet}>{bullet}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="awards">
        <h2 id="awards">Challenges &amp; awards</h2>
        <ul className={styles.bullets}>
          {awards.map(({ placement, event, venue }) => (
            <li key={event}><strong>{placement}</strong> · {event}, {venue}</li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="skills">
        <h2 id="skills">Skills</h2>
        <dl className={styles.skills}>
          <dt>Programming</dt>
          <dd>{skills.programming.map(({ name, proficiency }) => `${name} (${proficiency})`).join(', ')}</dd>
          <dt>Tools</dt>
          <dd>{skills.tools.join(', ')}</dd>
          <dt>Mathematics</dt>
          <dd>{skills.mathematics.join(', ')}</dd>
        </dl>
      </section>

      <p className={styles.references}>References available on request</p>
    </main>
  );
}
