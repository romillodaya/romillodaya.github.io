import type { Metadata } from 'next';
import {
  awards,
  hnswResiduals,
  identity,
  medicalImagingProjects,
  multigridHnsw,
  researchInterests,
  researchProjects,
} from '../content/profile';
import { SearchPath, VCycle } from './research-diagrams';
import styles from './research.module.css';

export const metadata: Metadata = {
  title: 'Research',
  description: `${identity.name}’s experiments with HNSW layers as coarse grids for graph Poisson problems and with error indicators for approximate nearest-neighbour search.`,
  alternates: { canonical: '/research/' },
};

export default function ResearchPage() {
  return (
    <main id="main-content" className="page-shell profile-page" tabIndex={-1}>
      <header className="page-hero">
        <h1>Research</h1>
        <p>{researchInterests.focus}</p>
        <nav aria-label="Research questions">
          <ul className={`detail-list ${styles.questions}`}>
            {researchProjects.map(({ slug, question }) => (
              <li key={slug}><a href={`#${slug}`}>{question}</a></li>
            ))}
          </ul>
        </nav>
      </header>

      <section className={styles.section} id={multigridHnsw.slug} aria-labelledby="multigrid-title">
        <h2 id="multigrid-title">{multigridHnsw.title}</h2>
        <div className={styles.split}>
          <div className={styles.prose}>
            <p>{multigridHnsw.intuition}</p>
            <h3>Experiment setup</h3>
            <p>{multigridHnsw.setup}</p>
            <p className={styles.displayEquation}>
              <span className={styles.equation} role="math" aria-label="L plus alpha I, in parentheses, times u equals f">
                (<var>L</var> + <var>α</var><var>I</var>)<var>u</var> = <var>f</var>
              </span>
            </p>
          </div>
          <VCycle />
        </div>

        <div className={`${styles.split} ${styles.results}`}>
          <div className={styles.prose}>
            <div className={styles.tableScroll} role="region" aria-labelledby="poisson-results" tabIndex={0}>
              <table className={styles.table}>
                <caption id="poisson-results">Graph Poisson results at a target tolerance of {multigridHnsw.tolerance}</caption>
                <thead>
                  <tr><th scope="col">Method</th><th scope="col">Result</th></tr>
                </thead>
                <tbody>
                  {multigridHnsw.results.map(({ method, result }) => (
                    <tr key={method}>
                      <th scope="row">{method}</th>
                      <td>{result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>{multigridHnsw.interpretation}</p>
          </div>
          <div className={styles.prose}>
            <h3>Limits</h3>
            <ul className="detail-list">
              {multigridHnsw.limits.map(limit => <li key={limit}>{limit}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.section} id={hnswResiduals.slug} aria-labelledby="residual-title">
        <h2 id="residual-title">{hnswResiduals.title}</h2>
        <div className={styles.split}>
          <div className={styles.prose}>
            <p>
              For a linear system, the residual{' '}
              <span className={styles.equation} role="math" aria-label="b minus A times x">
                <var>b</var> − <var>A</var><var>x</var>
              </span>{' '}
              is cheap to compute and helps bound the error without knowing the solution. {hnswResiduals.intuition}
            </p>
            <h3>Criteria I set before experimenting</h3>
            <ul className="detail-list">
              {hnswResiduals.criteria.map(criterion => <li key={criterion}>{criterion}</li>)}
            </ul>
          </div>
          <SearchPath />
        </div>

        <div className={`${styles.prose} ${styles.findings}`}>
          <h3>Findings</h3>
          <p>{hnswResiduals.benchmark}</p>
          <dl>
            {hnswResiduals.findings.map(({ label, detail }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
          <p>{hnswResiduals.status}</p>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="research-directions">
        <h2 id="research-directions">What I want to do in a PhD</h2>
        <ul className={`${styles.prose} ${styles.directions}`} role="list">
          {researchInterests.directions.map(({ title, description }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="earlier-work">
        <h2 id="earlier-work">Earlier work</h2>
        <div className={styles.split}>
          <div className={styles.prose}>
            <h3>Medical imaging</h3>
            <dl>
              {medicalImagingProjects.map(({ title, summary }) => (
                <div key={title}>
                  <dt>{title}</dt>
                  <dd>{summary}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className={styles.prose}>
            <h3>Challenge placings</h3>
            <dl>
              {awards.map(({ event, placement, venue }) => (
                <div key={event}>
                  <dt>{placement}</dt>
                  <dd>{event} · {venue}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </main>
  );
}
