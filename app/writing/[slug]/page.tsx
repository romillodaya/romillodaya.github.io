import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { formatDate, posts } from '../../../lib/writing';
import { DotFigure } from '../../components/dot-figure';
import { assetPath } from '../../../lib/asset-path';
import { Markdown } from '../markdown';
import { reading } from '../../fonts/reading';
import styles from '../writing.module.css';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  // A static export needs at least one path, so an empty section builds a placeholder that is a 404 page.
  return posts.length ? posts.map(({ slug }) => ({ slug })) : [{ slug: 'none' }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = posts.find((entry) => entry.slug === slug);
  return post ? { title: post.title, description: post.summary, alternates: { canonical: `/writing/${slug}/` } } : {};
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = posts.find((entry) => entry.slug === slug);
  if (!post) notFound();

  return (
    <main id="main-content" tabIndex={-1} data-scene={post.figure}>
      {post.figure && <DotFigure shape={post.figure} className={styles.figure} />}
      <article className={`page-shell ${styles.essay} ${reading.className}`}>
        <h1>{post.title}</h1>
        <time dateTime={post.date}>{formatDate(post.date)}</time>
        <Markdown text={post.body} />
        <p className={styles.more}><a href={assetPath('/writing/')}>More writing</a></p>
      </article>
    </main>
  );
}
