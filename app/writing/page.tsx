import type { Metadata } from 'next';
import { posts } from '../../lib/writing';
import { identity } from '../content/profile';
import { PostList } from './post-list';

export const metadata: Metadata = {
  title: 'Writing',
  description: `Essays by ${identity.name}, mostly on things other than work.`,
  alternates: { canonical: '/writing/' },
  // The page stays out of search until there is something to read.
  robots: posts.length ? undefined : { index: false },
};

export default function WritingPage() {
  return (
    <main id="main-content" className="page-shell profile-page" tabIndex={-1}>
      <header className="page-hero">
        <h1>Writing</h1>
        <p>{posts.length ? 'Mostly about things other than work.' : 'The first piece is on its way.'}</p>
      </header>
      <PostList posts={posts} />
    </main>
  );
}
