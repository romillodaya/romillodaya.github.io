import { assetPath } from '../../lib/asset-path';
import { formatDate, type Post } from '../../lib/writing';
import styles from './writing.module.css';

export function PostList({ posts }: { posts: readonly Post[] }) {
  return (
    <ul className={styles.list} role="list">
      {posts.map(({ slug, title, date, summary }) => (
        <li key={slug}>
          <a href={assetPath(`/writing/${slug}/`)}>{title}</a>
          <p>{summary}</p>
          <time dateTime={date}>{formatDate(date)}</time>
        </li>
      ))}
    </ul>
  );
}
