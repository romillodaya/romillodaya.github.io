import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import { lstat, readdir, readFile, realpath } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const publicDir = fileURLToPath(new URL('../../public/', import.meta.url));
export const notesDir = join(publicDir, 'notes');
export const outputDir = join(notesDir, 'field-manual');
export const iterations = 600_000;
export const checkValue = Buffer.from('Private notes key check v1');
export const runtimeFiles = ['_unlock.js', '_unlock.css'];
const excludedDirs = new Set(['node_modules', '__pycache__']);
const htmlTemplate = new URL('loader.html', import.meta.url);

export async function listFiles(root, { source = false } = {}) {
  async function walk(directory) {
    const paths = [];
    for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
      if (source && (entry.name.startsWith('.') || excludedDirs.has(entry.name))) continue;
      const path = join(directory, entry.name);
      if (entry.isDirectory()) paths.push(...await walk(path));
      else if (entry.isFile()) paths.push(path);
      else throw new Error('Notes trees must contain only regular files and directories.');
    }
    return paths;
  }
  return (await walk('')).sort();
}

export async function readSource() {
  const root = await realpath(process.env.NOTES_SOURCE ?? '/Users/romil/projects/Fable-5.2');
  const relativeToSource = relative(root, publicDir);
  const relativeToPublic = relative(publicDir, root);
  if ([relativeToSource, relativeToPublic].some((path) => path !== '..' && !path.startsWith('../'))) {
    throw new Error('The notes source and the public directory must be separate.');
  }
  const paths = await listFiles(root, { source: true });
  if (!paths.includes('index.html')) throw new Error('The notes source must contain index.html.');
  return { root, paths };
}

export async function checkOutputParent() {
  for (const directory of [publicDir, notesDir]) {
    const entry = await lstat(directory).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (entry && !entry.isDirectory()) throw new Error('The notes output requires real public and notes directories.');
  }
}

export function payloadPath(path) {
  return path.endsWith('.html') ? path : `${path}.enc`;
}

export function deriveKey(password, salt) {
  if (!password) throw new Error('Enter a nonempty notes password.');
  return pbkdf2Sync(password, salt, iterations, 32, 'sha256');
}

export function encrypt(bytes, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  return Buffer.concat([iv, cipher.update(bytes), cipher.final(), cipher.getAuthTag()]);
}

export function decrypt(bytes, key) {
  if (bytes.length < 28) throw new Error('Invalid encrypted payload.');
  const decipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
  decipher.setAuthTag(bytes.subarray(-16));
  return Buffer.concat([decipher.update(bytes.subarray(12, -16)), decipher.final()]);
}

export async function readTemplate() {
  return readFile(htmlTemplate, 'utf8');
}

export function renderLoader(template, path, metadata, bytes) {
  const prefix = '../'.repeat(path.split('/').length - 1);
  const payload = JSON.stringify({ ...metadata, page: bytes.toString('base64') });
  return template.replaceAll('{{prefix}}', prefix).replace('{{payload}}', payload);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

export function directoryPages(paths) {
  const directories = new Map();
  const downloadDirectories = new Set();
  for (const path of paths) {
    const segments = path.split('/');
    for (let depth = 1; depth < segments.length; depth++) {
      const directory = segments.slice(0, depth).join('/');
      if (!path.endsWith('.html') && segments[0] !== 'assets') downloadDirectories.add(directory);
      const name = segments[depth];
      const isDirectory = depth < segments.length - 1;
      const entries = directories.get(directory) ?? new Map();
      entries.set(name, isDirectory);
      directories.set(directory, entries);
    }
  }
  const pages = new Map();
  for (const [directory, entries] of directories) {
    if (!downloadDirectories.has(directory) || entries.has('index.html')) continue;
    const prefix = '../'.repeat(directory.split('/').length);
    const title = escapeHtml(directory);
    const links = [...entries].map(([name, isDirectory]) => {
      const suffix = isDirectory ? '/' : '';
      return `<li><a href="${encodeURIComponent(name)}${suffix}">${escapeHtml(name)}${suffix}</a></li>`;
    });
    pages.set(`${directory}/index.html`, Buffer.from(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><link rel="stylesheet" href="${prefix}assets/style.css"><script src="${prefix}assets/site.js"></script>
</head><body><main><h1>${title}</h1><p><a href="${prefix}index.html">Back to contents</a></p><ul>
${links.join('\n')}
</ul></main></body></html>`));
  }
  return pages;
}

export function runtimeSource(name) {
  return new URL(name, import.meta.url);
}
