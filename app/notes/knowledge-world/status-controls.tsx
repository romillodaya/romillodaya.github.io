'use client';

import { useRef, useState } from 'react';
import { statusLabels, type Status } from '../../../lib/knowledge-labels';
import { parseProgress, saveProgress, setStatus, useProgress } from './progress';
import styles from './knowledge.module.css';

export function StatusSelect({ id, title }: { id: string; title: string }) {
  const status = useProgress()[id] ?? '';

  return (
    <select
      className={styles.select}
      data-status={status || undefined}
      aria-label={`Your progress on ${title}`}
      value={status}
      onChange={(event) => setStatus(id, event.target.value as Status | '')}
    >
      <option value="">Not started</option>
      {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  );
}

export function KnownCount({ ids }: { ids: string[] }) {
  const progress = useProgress();
  const known = ids.filter((id) => progress[id] === 'know').length;
  return <>{known > 0 && `${known} of `}{ids.length} topics{known > 0 && ' known'}</>;
}

/** Fills up as topics are marked as known. */
export function KnownBar({ ids }: { ids: string[] }) {
  const progress = useProgress();
  const known = ids.filter((id) => progress[id] === 'know').length;
  return known > 0 && <span className={styles.bar} aria-hidden="true"><i style={{ width: `${(known / ids.length) * 100}%` }} /></span>;
}

export function ProgressBackup() {
  const progress = useProgress();
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const statuses = Object.values(progress);

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'knowledge-world-progress.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function restore(file: File) {
    try {
      const restored = parseProgress(await file.text());
      saveProgress({ ...progress, ...restored });
      setMessage(`Restored ${Object.keys(restored).length} topics.`);
    } catch {
      setMessage('That file is not a progress backup.');
    }
  }

  return (
    <div>
      <dl className={styles.tally}>
        {Object.entries(statusLabels).map(([value, label]) => (
          <div key={value}><dt>{label}</dt><dd>{statuses.filter((status) => status === value).length}</dd></div>
        ))}
      </dl>
      <div className={styles.row}>
        <button type="button" className={styles.button} onClick={download} disabled={!statuses.length}>Download backup</button>
        <button type="button" className={styles.button} onClick={() => input.current?.click()}>Restore backup</button>
        <input
          ref={input}
          type="file"
          accept="application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void restore(file);
            event.target.value = '';
          }}
        />
        <span role="status" className={styles.muted}>{message}</span>
      </div>
    </div>
  );
}
