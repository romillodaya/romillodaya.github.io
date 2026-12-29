import { useSyncExternalStore } from 'react';
import { statusLabels, type Status } from '../../../lib/knowledge-labels';

export type Progress = Record<string, Status>;

const storageKey = 'knowledge-world-progress';
const empty: Progress = {};
const listeners = new Set<() => void>();
let stored: string | null = null;
let progress = empty;

export function parseProgress(value: string): Progress {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Not a progress backup.');
  return Object.fromEntries(Object.entries(parsed).filter(([, status]) => Object.hasOwn(statusLabels, status)));
}

function read() {
  try {
    const value = localStorage.getItem(storageKey);
    if (value !== stored) {
      stored = value;
      progress = value ? parseProgress(value) : empty;
    }
  } catch {
    // Storage is blocked or damaged. Keep what this visit has.
  }
  return progress;
}

export function saveProgress(next: Progress) {
  progress = next;
  try {
    stored = JSON.stringify(next);
    localStorage.setItem(storageKey, stored);
  } catch {
    // The choice still applies until the page closes.
  }
  listeners.forEach((listener) => listener());
}

export function setStatus(id: string, status: Status | '') {
  const next = { ...read() };
  if (status) next[id] = status;
  else delete next[id];
  saveProgress(next);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export const useProgress = () => useSyncExternalStore(subscribe, read, () => empty);
