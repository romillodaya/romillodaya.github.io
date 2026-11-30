import type { Metadata } from 'next';
import { assetPath } from '../../lib/asset-path';
import { Portrait } from '../components/design-elements';
import { SocialLinks } from '../components/social-links';
import { cvPdfPath, education, experience, identity, skills } from '../content/profile';

export const metadata: Metadata = {
  title: 'About',
  description: `${identity.name}’s education and experience in machine learning, including medical-image segmentation, real-time badminton analytics, and audio models.`,
  alternates: { canonical: '/about/' },
};

// TODO(romil): confirm the details of Prof. Acharya's course and the multigrid tutorial before including those anecdotes.
export default function AboutPage() {
  return (
    <main id="main-content" className="page-shell profile-page" tabIndex={-1}>
      <header className="about-introduction">
        <div className="page-hero">
          <h1>About {identity.givenName}</h1>
          <p>I worked on medical-image segmentation in the Signal and Image Processing lab during my B.Tech. During my M.E. in Machine Learning, I earned an A+ in Applied Linear Algebra.</p>
          <p>At Coachbuddy.ai, I used convex optimization to reconstruct a badminton shuttle’s 3D trajectory from 2D video. My work on numerical methods now focuses on multilevel solvers on graphs built from data and error indicators for approximate search.</p>
          <SocialLinks />
        </div>
        <Portrait />
      </header>

      <section className="profile-section" aria-labelledby="experience">
        <h2 id="experience">Experience</h2>
        <ol className="profile-timeline" role="list">
          {experience.map(({ role, organization, location, period, summary }) => (
            <li key={organization}>
              <p className="timeline-period">{period}</p>
              <div className="timeline-detail">
                <h3>{role}, {organization}</h3>
                {location && <p className="timeline-meta">{location}</p>}
                <p>{summary}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="profile-section" aria-labelledby="education">
        <h2 id="education">Education</h2>
        <ol className="profile-timeline" role="list">
          {education.map(({ degree, institution, location, period, cgpa, highlights }) => (
            <li key={degree}>
              <p className="timeline-period">{period}</p>
              <div className="timeline-detail">
                <h3>{degree}</h3>
                <p className="timeline-meta">{institution}, {location}</p>
                <p><strong>CGPA {cgpa}</strong></p>
                <p>{highlights.join(' ')}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="profile-section" aria-labelledby="skills">
        <h2 id="skills">Skills</h2>
        <dl className="profile-skills">
          <dt>Programming</dt>
          <dd>{skills.programming.map(({ name, proficiency }) => `${name} (${proficiency})`).join(', ')}</dd>
          <dt>Tools</dt>
          <dd>{skills.tools.join(', ')}</dd>
          <dt>Mathematics</dt>
          <dd>{skills.mathematics.join(', ')}</dd>
        </dl>
      </section>

      <section className="profile-section" aria-labelledby="cv">
        <h2 id="cv">CV</h2>
        <div className="hero-actions profile-actions">
          <a className="primary-link" href={assetPath(cvPdfPath)} download>Download CV (PDF)</a>
          <a className="text-link" href={assetPath('/cv/')}>View CV online</a>
        </div>
      </section>
    </main>
  );
}
