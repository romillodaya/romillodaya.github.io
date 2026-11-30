import type { Publication } from '../content/profile';

export function formatBibtex(publication: Publication) {
  const { abbreviatedAuthors, authors, citationKey, issue, kind, pages, part, series, title, venue, volume, year } = publication;
  const bibtexAuthors = authors.map(({ initials, familyName }) => `${familyName}, ${initials}`);
  if (abbreviatedAuthors) bibtexAuthors.push('others');

  const fields = [
    `author = {${bibtexAuthors.join(' and ')}}`,
    `title = {{${title}}}`,
    kind === 'article' ? `journal = {${venue}}` : `booktitle = {${part ? `${venue}, ${part}` : venue}}`,
  ];

  if (series) fields.push(`series = {${series}}`);
  if (volume) fields.push(`volume = {${volume}}`);
  if (issue) fields.push(`number = {${issue}}`);
  fields.push(`year = {${year}}`, `pages = {${pages.replace('–', '--')}}`);
  // TODO(romil): add DOI after verifying each publication's identifier.

  return [`@${kind}{${citationKey},`, fields.map(field => `  ${field}`).join(',\n'), '}'].join('\n');
}
