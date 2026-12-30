# Romil Lodaya: version 3, light with moving dots

**This branch is a saved copy.** It is the site as it was live at [romillodaya.com](https://romillodaya.com) on 30 December 2026, before the fresh start. Please leave it as it is.

![Version 3: the homepage, writing, notes and dark mode](v3_light_moving_dots.png)

**How to recognise it:** soft colours on a light page, with dots that rearrange into a new shape for each project as you scroll.

**What was here:** six project stories on the homepage, three essays, papers, the search experiments, an about page, an unlisted CV, the Field Manual and the Knowledge World.

**To see it again:** run `git switch v3_light_moving_dots`, then `npm ci` and `npm run dev`.

## Saved versions

| Branch | Look |
| --- | --- |
| [`v1_dark_light_amoled`](https://github.com/romillodaya/romillodaya.github.io/tree/v1_dark_light_amoled) | The first site |
| [`v2_dark_theme_amoled`](https://github.com/romillodaya/romillodaya.github.io/tree/v2_dark_theme_amoled) | Dark notebook with sample photos |
| `v3_light_moving_dots` | This one |

The steps in between are in this branch's history. For example, `223b071` is the soft dark site from September and `f8335e8` is the first December version.

## About the code

Next.js personal site with home, papers, and about pages, plus a write-up at `/research/`. The CV at `/cv/` is unlisted: nothing links to it and it carries `noindex`. GitHub Pages serves the static export from `out/`.

## Run locally

Use Node.js 22.13 or later.

```bash
npm ci
npm run dev
```

## Edit the content

The project stories on the homepage are in [`app/page.tsx`](app/page.tsx), and the dot shapes that go with them are in [`app/components/dot-shapes.ts`](app/components/dot-shapes.ts). Each shape's four colours, for light and dark, are in [`app/scenes.css`](app/scenes.css). [`app/content/profile.ts`](app/content/profile.ts) holds contact details, papers, the search experiments, and CV data. The header links are in [`app/components/site-navigation.ts`](app/components/site-navigation.ts). Use `assetPath()` for public assets and plain internal links so they work under a GitHub Pages repository subpath.

To add a publication, add a record to `publications` in `profile.ts`. Supply a unique BibTeX key, the verified citation fields, and authors in citation order. Use the zero-based `selfIndex` to bold Romil’s name in a complete author list, or `abbreviatedAuthors` when the citation uses “et al.” The papers and CV pages read this list.

## Write a post

Copy `content/writing/_example.md` to a new name such as `on-being-wrong.md`. The file name becomes the address. Files that start with an underscore are drafts and are not published, but they are visible in the public repository. Writing appears in the menu, on the homepage, and in the sitemap once the first post exists.

## Build and check

```bash
npm run lint
npm run build:pages
```

The GitHub Actions workflow deploys on pushes to `main` and uses the public URL supplied by the Pages action for canonical URLs and the sitemap. To check a repository subpath locally, set `GITHUB_ACTIONS=true`, `GITHUB_REPOSITORY` to the project repository, and `NEXT_PUBLIC_SITE_URL` to its full public URL.

## Regenerate the CV PDF

On macOS with Google Chrome installed in `/Applications`, run `npm run build:pages` and then `npm run cv:pdf`. The script prints the exported CV to A4 and updates `romil-lodaya-cv.pdf` in both `public/cv/` and `out/cv/`.

## Field Manual notes

Run `npm run notes:publish` to copy the Field Manual from `/Users/romil/projects/Fable-5.2` (or `NOTES_SOURCE`) into `public/notes/field-manual/`, then commit that folder. The script also adds the site's menu, colours and fonts from [`scripts/notes/theme/`](scripts/notes/theme), so run it again after changing those files, [`app/scenes.css`](app/scenes.css), [`app/frame.css`](app/frame.css) or the site menu. The manual is served at `/notes/field-manual/` and linked from the site menu. It is not in the sitemap, and every page carries `noindex, nofollow`, so search engines are asked not to list it.

## Knowledge World

`/notes/knowledge-world/` is a linked map of topics, built from one JSON file per area in `content/knowledge/domains/`. It is linked from the site menu and carries `noindex` like the Field Manual. [`content/knowledge/GUIDE.md`](content/knowledge/GUIDE.md) describes the format and how to add a topic.

```bash
npm run notes:check                          # structure and topic links
npm run notes:check -- --links optimization  # also check that area's URLs and paper titles
```

A new area also needs an import in [`lib/knowledge.ts`](lib/knowledge.ts).
