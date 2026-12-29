import { assetPath } from '../../lib/asset-path';
import { formatDate, type Post } from '../../lib/writing';
import { DotFigure } from '../components/dot-figure';
import styles from './writing.module.css';

export function PostList({ posts }: { posts: readonly Post[] }) {
  return (
    <ul className={styles.list} role="list">
      {posts.map(({ slug, title, date, summary, figure = 'wave' }) => (
        <li key={slug} className={styles.card} data-tint={figure} data-hover>
          <DotFigure shape={figure} className={styles.cardFigure} onlyOnHover />
          <h3><a href={assetPath(`/writing/${slug}/`)}>{title}</a></h3>
          <p>{summary}</p>
          <time dateTime={date}>{formatDate(date)}</time>
        </li>
      ))}
    </ul>
  );
}
