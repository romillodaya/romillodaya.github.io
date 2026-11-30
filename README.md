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

## Private notes

Run `npm run notes:encrypt` and enter a strong, unique passphrase twice at the hidden prompt. Set `NOTES_SOURCE` if the source is outside `/Users/romil/projects/Fable-5.2`. The build uses `NOTES_PASSWORD` when supplied, and `npm run notes:verify` requires it in the environment.

Commit only the generated ciphertext and the generic unlock files under `public/notes/field-manual/`. File and directory names remain public. Open `/notes/field-manual/` on the deployed site and use “Remember on this device” only in a trusted browser. The password cannot be recovered. If you lose it, rebuild from the source with a new one.
