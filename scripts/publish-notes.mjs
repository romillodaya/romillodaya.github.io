import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { checkOutputParent, directoryPages, outputDir, readSource } from './notes/format.mjs';
import { applyTheme, buildTheme } from './notes/theme.mjs';

// The notes are left out of the sitemap, and every page asks search engines not to index it or follow its links.
const noindex = '<meta name="robots" content="noindex, nofollow">';

function markUnlisted(html, path) {
  if (/<meta[^>]+name=["']robots["']/i.test(html)) return html;
  const head = html.match(/<head[^>]*>/i);
  if (!head) throw new Error(`${path} has no <head> to add the noindex tag to.`);
  return html.replace(head[0], `${head[0]}\n${noindex}`);
}

async function main() {
  const { root, paths } = await readSource();
  await checkOutputParent();
  const extraPages = directoryPages(paths);

  await rm(outputDir, { recursive: true, force: true });
  for (const path of [...paths, ...extraPages.keys()]) {
    const original = extraPages.get(path) ?? await readFile(join(root, path));
    const destination = join(outputDir, path);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, path.endsWith('.html') ? applyTheme(markUnlisted(original.toString('utf8'), path), path) : original);
  }

  await buildTheme(outputDir);

  console.log(`Copied ${paths.length} files and ${extraPages.size} directory pages into public/notes/field-manual/.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
