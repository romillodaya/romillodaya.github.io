import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

/** The colours of each part of the manual, matching the same subjects in the Knowledge World. */
const sectionScenes = {
  start: 'loop', starter: 'loop', templates: 'loop', tools: 'loop',
  foundations: 'proof', models: 'cells', training: 'search', rl: 'badminton', compute: 'road',
  evaluation: 'wave', craft: 'world', inference: 'alerts', library: 'speech',
};

/** Bundles theme.css, theme.ts and the site's fonts into the published manual. */
export function buildTheme(outputDir) {
  return build({
    entryPoints: ['css', 'ts'].map((type) => fileURLToPath(new URL(`./theme/theme.${type}`, import.meta.url))),
    outdir: join(outputDir, 'assets'),
    bundle: true,
    minify: true,
    target: 'es2022',
    supported: { 'color-functions': true, nesting: true },
    loader: { '.woff2': 'file' },
    assetNames: 'fonts/[name]',
    define: { SECTION_SCENES: JSON.stringify(sectionScenes) },
  });
}

/** Links the theme after the manual's own stylesheet and gives the page its colours. */
export function applyTheme(html, path) {
  const stylesheet = html.match(/<link rel="stylesheet" href="([^"]*)assets\/style\.css[^"]*">/);
  const body = html.match(/<body>/);
  if (!stylesheet || !body) return html;
  const [link, prefix] = stylesheet;
  const scene = sectionScenes[path.split('/')[0]] ?? 'loop';
  return html
    .replace(link, `${link}<link rel="stylesheet" href="${prefix}assets/theme.css"><script src="${prefix}assets/theme.js"></script>`)
    .replace(body[0], `<body data-tint="${scene}"${path === 'index.html' ? ' data-home' : ''}>`);
}
