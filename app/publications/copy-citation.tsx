'use client';

import { useState } from 'react';

export function CopyCitation({ bibtex }: { bibtex: string }) {
  const [status, setStatus] = useState('');

  async function copyCitation() {
    try {
      await navigator.clipboard.writeText(bibtex);
      setStatus('BibTeX copied.');
    } catch {
      setStatus('Select and copy the BibTeX below.');
    }
  }

  return (
    <div className="citation-actions">
      <button type="button" onClick={copyCitation}>Copy BibTeX</button>
      <span role="status">{status}</span>
    </div>
  );
}
