# Romil Lodaya

Next.js personal site with home, research, publications, CV, and about pages. GitHub Pages serves the static export from `out/`.

## Run locally

Use Node.js 22.13 or later.

```bash
npm ci
npm run dev
```

## Edit the content

[`app/content/profile.ts`](app/content/profile.ts) is the single source for profile details, research, publications, experience, and CV data. The header, footer, and sitemap share the routes in [`app/components/site-navigation.ts`](app/components/site-navigation.ts). Use `assetPath()` for public assets and plain internal links so they work under a GitHub Pages repository subpath.

To add a publication, add a record to `publications` in `profile.ts`. Supply a unique BibTeX key, the verified citation fields, and authors in citation order. Use the zero-based `selfIndex` to bold Romil’s name in a complete author list, or `abbreviatedAuthors` when the citation uses “et al.” The home, publications, and CV pages read this list.

## Build and check

```bash
npm run lint
npm run build:pages
```

The GitHub Actions workflow deploys on pushes to `main` and uses the public URL supplied by the Pages action for canonical URLs and the sitemap. To check a repository subpath locally, set `GITHUB_ACTIONS=true`, `GITHUB_REPOSITORY` to the project repository, and `NEXT_PUBLIC_SITE_URL` to its full public URL.

## Regenerate the CV PDF

On macOS with Google Chrome installed in `/Applications`, run `npm run build:pages` and then `npm run cv:pdf`. The script prints the exported CV to A4 and updates `romil-lodaya-cv.pdf` in both `public/cv/` and `out/cv/`.

## Field Manual notes

Run `npm run notes:publish` to copy the Field Manual from `/Users/romil/projects/Fable-5.2` (or `NOTES_SOURCE`) into `public/notes/field-manual/`, then commit that folder. It is served at `/notes/field-manual/` and is unlisted: nothing on the site links to it, it is not in the sitemap, and every page carries `noindex, nofollow`. Anyone with the URL can read it.

## Knowledge World

`/notes/knowledge-world/` is a linked map of topics, built from one JSON file per area in `content/knowledge/domains/`. It is unlisted in the same way as the Field Manual. [`content/knowledge/GUIDE.md`](content/knowledge/GUIDE.md) describes the format and how to add a topic.

```bash
npm run notes:check                          # structure and topic links
npm run notes:check -- --links optimization  # also check that area's URLs and paper titles
```

A new area also needs an import in [`lib/knowledge.ts`](lib/knowledge.ts).
