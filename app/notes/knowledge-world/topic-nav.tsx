'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './knowledge.module.css';
import { useProgress } from './progress';

/** The list of topics beside the page. It marks the topic being read and shows your progress on each one. */
export function TopicNav({ label, topics }: { label: string; topics: { id: string; title: string }[] }) {
  const nav = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState('');
  const progress = useProgress();

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const reached = entries.find(({ isIntersecting }) => isIntersecting);
      if (reached) setCurrent(reached.target.id);
    }, { rootMargin: '-20% 0px -75%' });
    document.querySelectorAll('article[id]').forEach((topic) => observer.observe(topic));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>('[aria-current]');
    if (link) nav.current!.scrollTop = link.offsetTop - nav.current!.clientHeight / 2;
  }, [current]);

  return (
    <nav ref={nav} className={styles.contents} aria-label={label}>
      <ul role="list">
        {topics.map(({ id, title }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === current ? 'true' : undefined} data-status={progress[id]}>{title}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
