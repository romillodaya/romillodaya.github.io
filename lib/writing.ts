import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { shapeBuilders, type ShapeName } from '../app/components/dot-shapes';

export type Post = { slug: string; title: string; date: string; summary: string; body: string; figure?: ShapeName };

const folder = join(process.cwd(), 'content/writing');

function readPost(file: string): Post {
  const [, header, body] = readFileSync(join(folder, file), 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  const fields = Object.fromEntries((header ?? '').split('\n').map((line) => {
    const colon = line.indexOf(':');
    return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
  }));
  const { title, date, summary, figure } = fields;
  if (!title || !summary || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
    throw new Error(`content/writing/${file} needs a title, a summary, and a date like 2026-12-29 between --- lines.`);
  }
  if (figure && !(figure in shapeBuilders)) {
    throw new Error(`content/writing/${file} asks for the figure "${figure}". Choose one of: ${Object.keys(shapeBuilders).join(', ')}.`);
  }
  return { slug: file.replace(/\.md$/, ''), title, date, summary, body, figure: figure as ShapeName | undefined };
}

/** Newest first. Files that start with an underscore are drafts and never published. */
export const posts = readdirSync(folder)
  .filter((file) => file.endsWith('.md') && !file.startsWith('_'))
  .map(readPost)
  .sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug));

export function formatDate(date: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));
}
