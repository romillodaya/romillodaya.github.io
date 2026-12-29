import type { Metadata } from 'next';
import { assetPath } from '../../lib/asset-path';
import { PageIntro } from '../components/page-intro';
import { identity, skills } from '../content/profile';

export const metadata: Metadata = {
  title: 'About',
  description: `A short introduction to ${identity.name}, a machine learning engineer.`,
  alternates: { canonical: '/about/' },
};

const linkedin = identity.links.find(({ icon }) => icon === 'linkedin');

export default function AboutPage() {
  return (
    <main id="main-content" className="page-shell profile-page" tabIndex={-1}>
      <PageIntro title="About me" shape="speech" />
      <div className="prose">
        <p>I’m a machine learning engineer. I’ve built models for sports video, medical images, payment systems and sound.</p>
        <p>I studied electronics first and machine learning after that. I also run small experiments in numerical maths, like <a href={assetPath('/research/')}>the ones on fast search</a>.</p>
        <p>I mostly write {skills.programming[0].name} and use {skills.tools[0]}.</p>
        <p>
          The best way to reach me is <a href={`mailto:${identity.email}`}>email</a>.
          {linkedin && <> My work history is on <a href={linkedin.href}>{linkedin.name}</a>.</>}
        </p>
      </div>
    </main>
  );
}
