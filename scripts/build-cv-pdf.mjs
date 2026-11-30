import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'out');
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const pdfPath = 'cv/romil-lodaya-cv.pdf';

const contentTypes = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
};

async function readExportBasePath() {
  try {
    await readFile(join(out, 'cv', 'index.html'));
    const manifest = JSON.parse(await readFile(join(root, '.next', 'routes-manifest.json'), 'utf8'));
    return manifest.basePath;
  } catch (error) {
    throw new Error('Run npm run build:pages before generating the CV PDF.', { cause: error });
  }
}

async function serveExport(basePath) {
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (!pathname.startsWith(`${basePath}/`)) {
        response.writeHead(404).end();
        return;
      }

      const relativePath = pathname.slice(basePath.length + 1);
      const filename = resolve(out, pathname.endsWith('/') ? join(relativePath, 'index.html') : relativePath);
      if (!filename.startsWith(`${out}${sep}`)) {
        response.writeHead(404).end();
        return;
      }

      const body = await readFile(filename);
      response.writeHead(200, { 'Content-Type': contentTypes[extname(filename)] ?? 'application/octet-stream' });
      response.end(body);
    } catch (error) {
      const missing = error.code === 'ENOENT' || error.code === 'EISDIR';
      response.writeHead(missing ? 404 : 500).end();
    }
  });

  await new Promise((ready, fail) => {
    server.once('error', fail);
    server.listen(0, '127.0.0.1', ready);
  });
  return server;
}

const basePath = await readExportBasePath();
const temporaryDir = await mkdtemp(join(tmpdir(), 'romil-cv-'));
let server;

try {
  server = await serveExport(basePath);
  const url = `http://127.0.0.1:${server.address().port}${basePath}/cv/`;
  const temporaryPdf = join(temporaryDir, 'cv.pdf');
  await run(chrome, [
    '--headless',
    '--no-first-run',
    '--disable-background-networking',
    `--user-data-dir=${join(temporaryDir, 'chrome')}`,
    `--print-to-pdf=${temporaryPdf}`,
    '--no-pdf-header-footer',
    url,
  ], { timeout: 60_000 });

  const pdf = await readFile(temporaryPdf, 'latin1');
  const pageCount = (pdf.match(/\/Type\s*\/Page\b/g) ?? []).length;
  if (!pdf.startsWith('%PDF-') || pageCount !== 2) {
    throw new Error(`Expected a two-page CV PDF. Found ${pageCount} pages.`);
  }

  const publicPdf = join(root, 'public', pdfPath);
  await mkdir(dirname(publicPdf), { recursive: true });
  await copyFile(temporaryPdf, publicPdf);
  await copyFile(temporaryPdf, join(out, pdfPath));
  console.log(`Wrote public/${pdfPath} and out/${pdfPath} (${pageCount} pages).`);
} finally {
  server?.close();
  await rm(temporaryDir, { recursive: true, force: true });
}
