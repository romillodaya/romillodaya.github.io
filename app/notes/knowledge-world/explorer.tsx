'use client';

import { useEffect, useMemo, useState } from 'react';
import { levelLabels, priorityLabels, statusLabels, type SearchRow } from '../../../lib/knowledge-labels';
import { useProgress } from './progress';
import { StatusSelect } from './status-controls';
import styles from './knowledge.module.css';

const pageSize = 30;
const noFilters = { area: '', priority: '', level: '', status: '' };

function score([, title, , , , what, why]: SearchRow, areaTitle: string, terms: string[]) {
  const name = title.toLowerCase();
  const description = `${what} ${why} ${areaTitle}`.toLowerCase();
  let total = 0;
  for (const term of terms) {
    if (name.startsWith(term)) total += 8;
    else if (name.includes(` ${term}`)) total += 6;
    else if (name.includes(term)) total += 4;
    else if (description.includes(term)) total += 1;
    else return 0;
  }
  return total - name.length / 1000;
}

export function Explorer({ root, areas }: { root: string; areas: { id: string; title: string }[] }) {
  const [rows, setRows] = useState<SearchRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(noFilters);
  const [limit, setLimit] = useState(pageSize);
  const progress = useProgress();
  const areaTitles = useMemo(() => new Map(areas.map(({ id, title }) => [id, title])), [areas]);

  useEffect(() => {
    async function load() {
      const response = await fetch(`${root}search.json`);
      if (!response.ok) throw new Error(`Search data returned ${response.status}.`);
      setRows(await response.json() as SearchRow[]);
    }
    load().catch(() => setFailed(true));
  }, [root]);

  // Dropping a plural ending lets "mazes" find "maze".
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean).map((term) => (/[^s]s$/.test(term) && term.length > 3 ? term.slice(0, -1) : term));
  const active = terms.length > 0 || Object.values(filters).some(Boolean);
  const results = !rows || !active ? [] : rows
    .filter(([id, , area, priority, level]) => (
      (!filters.area || area === filters.area)
      && (!filters.priority || priority === filters.priority)
      && (!filters.level || String(level) === filters.level)
      && (!filters.status || (progress[id] ?? 'new') === filters.status)
    ))
    .map((row) => ({ row, rank: terms.length ? score(row, areaTitles.get(row[2]) ?? '', terms) : 1 }))
    .filter(({ rank }) => rank > 0)
    .sort((a, b) => b.rank - a.rank)
    .map(({ row }) => row);

  function choose(name: keyof typeof noFilters, label: string, options: [string, string][]) {
    return (
      <label className={styles.field}>
        <span>{label}</span>
        <select
          className={styles.select}
          value={filters[name]}
          onChange={(event) => {
            setFilters({ ...filters, [name]: event.target.value });
            setLimit(pageSize);
          }}
        >
          <option value="">Any</option>
          {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      </label>
    );
  }

  function surprise() {
    const unknown = rows?.filter(([id]) => progress[id] !== 'know') ?? [];
    const pick = unknown[Math.floor(Math.random() * unknown.length)];
    if (pick) window.location.assign(`${root}${pick[2]}/#${pick[0]}`);
  }

  return (
    <section aria-label="Search the collection">
      <div className={styles.searchRow}>
        <input
          className={styles.search}
          type="search"
          aria-label="Search topics"
          placeholder="Search topics, for example JAX, mazes or missing data"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(pageSize);
          }}
        />
        <button type="button" className={styles.button} onClick={surprise} disabled={!rows}>Surprise me</button>
      </div>
      <div className={styles.filters}>
        {choose('area', 'Area', areas.map(({ id, title }) => [id, title]))}
        {choose('priority', 'Importance', Object.entries(priorityLabels))}
        {choose('level', 'Level', Object.entries(levelLabels))}
        {choose('status', 'Your progress', [['new', 'Not started'], ...Object.entries(statusLabels)])}
        {active && (
          <button type="button" className={styles.button} onClick={() => { setQuery(''); setFilters(noFilters); }}>Clear</button>
        )}
      </div>
      <p role="status" className={styles.muted}>
        {failed && 'Search could not load. The area pages below still work.'}
        {rows && active && `${results.length} ${results.length === 1 ? 'topic' : 'topics'}`}
      </p>
      {results.length > 0 && (
        <ul className={styles.results} role="list">
          {results.slice(0, limit).map(([id, title, area, priority, level, what]) => (
            <li key={id}>
              <div>
                <a className={styles.resultTitle} href={`${root}${area}/#${id}`}>{title}</a>
                <p className={styles.meta}>{areaTitles.get(area)} · {priorityLabels[priority]} · {levelLabels[level]}</p>
                <p className={styles.clamp}>{what}</p>
              </div>
              <StatusSelect id={id} title={title} />
            </li>
          ))}
        </ul>
      )}
      {results.length > limit && (
        <button type="button" className={styles.button} onClick={() => setLimit(limit + pageSize)}>Show more</button>
      )}
    </section>
  );
}
