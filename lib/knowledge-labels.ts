export const priorityLabels = {
  must: 'Must know',
  should: 'Should know',
  niche: 'Niche',
  fun: 'For fun',
} as const;
export const levelLabels = {
  1: 'Start here',
  2: 'Core',
  3: 'Advanced',
  4: 'Frontier',
} as const;
export const statusLabels = {
  want: 'Want to learn',
  learning: 'Learning',
  know: 'Know it',
} as const;

export type Priority = keyof typeof priorityLabels;
export type Level = keyof typeof levelLabels;
export type Status = keyof typeof statusLabels;

/** One row of search.json: id, title, area id, priority, level, what it is, why it matters. */
export type SearchRow = [string, string, string, Priority, Level, string, string];
