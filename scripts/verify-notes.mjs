import { equal } from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  checkOutputParent, checkValue, decrypt, deriveKey, directoryPages, iterations, listFiles,
  notesDir, outputDir, payloadPath, readSource, readTemplate, renderLoader, runtimeFiles, runtimeSource,
} from './notes/format.mjs';

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function normalize(text) {
  return text.replace(/<[^>]*>/g, ' ')
    .replace(/&([a-z]+|#\d+|#x[0-9a-f]+);/gi, (match, entity) => {
      if (!entity.startsWith('#')) return entities[entity] ?? match;
      const code = entity.startsWith('#x') ? Number.parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      return code <= 0x10ffff ? String.fromCodePoint(code) : match;
    })
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

async function samplePhrases(root, paths) {
  const phrases = new Set();
  function add(text, maxWords) {
    const words = normalize(text).split(' ');
    const phrase = words.slice(0, maxWords).join(' ');
    if (words.length >= 3 && phrase.length >= 18 && /[a-z]/.test(phrase)) phrases.add(phrase);
  }

  for (const path of paths) {
    if (path.endsWith('.html')) {
      const html = await readFile(join(root, path), 'utf8');
      for (const [, tag, text] of html.matchAll(/<(title|h[1-4]|p)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
        add(text, tag.toLowerCase() === 'p' ? 9 : 16);
      }
    } else if (/\.(txt|tex)$/.test(path)) {
      const text = await readFile(join(root, path), 'utf8');
      for (const line of text.split('\n')) add(line, 9);
    }
  }
  if (phrases.size < 40) throw new Error(`Need at least 40 distinctive source phrases. Found ${phrases.size}.`);
  return phrases;
}

async function scanOutputs(root, paths) {
  const phrases = await samplePhrases(root, paths);
  for (const path of await listFiles(notesDir)) {
    const contents = await readFile(join(notesDir, path), 'utf8');
    const raw = contents.toLowerCase();
    const normalized = normalize(contents);
    for (const phrase of phrases) {
      if (raw.includes(phrase) || normalized.includes(phrase)) {
        throw new Error(`Found a source plaintext phrase in public/notes/${path}.`);
      }
    }
  }
  return phrases.size;
}

function readPayload(loader) {
  const data = loader.match(/<script id="notes-payload" type="application\/json">([^<]+)<\/script>/);
  if (!data) throw new Error('Missing encrypted page payload.');
  return JSON.parse(data[1]);
}

async function main() {
  const password = process.env.NOTES_PASSWORD;
  if (!password) throw new Error('Set NOTES_PASSWORD to verify the notes.');
  const { root, paths } = await readSource();
  await checkOutputParent();
  const index = readPayload(await readFile(join(outputDir, 'index.html'), 'utf8'));
  const salt = Buffer.from(index.salt, 'base64');
  equal(salt.length, 16, 'The salt must be 16 bytes.');
  equal(index.iterations, iterations, 'Incorrect PBKDF2 iteration count.');
  const key = deriveKey(password, salt);
  const check = Buffer.from(index.check, 'base64');
  try {
    equal(decrypt(check, key).equals(checkValue), true);
  } catch {
    throw new Error('Wrong password or damaged key check.');
  }

  const count = await scanOutputs(root, paths);
  const pages = directoryPages(paths);
  const encryptedFiles = [...paths, ...pages.keys()];
  const expected = new Set([...runtimeFiles, ...encryptedFiles.map(payloadPath)]);
  for (const path of await listFiles(outputDir)) {
    if (!expected.delete(path)) throw new Error(`Unexpected output file: ${path}`);
  }
  if (expected.size) throw new Error(`Missing output file: ${expected.values().next().value}`);

  for (const file of runtimeFiles) {
    const expected = await readFile(runtimeSource(file));
    const contents = await readFile(join(outputDir, file));
    equal(contents.equals(expected), true, `Invalid unlock asset: ${file}`);
  }

  const template = await readTemplate();
  const metadata = { iterations, salt: index.salt, check: index.check };
  const ivs = new Set([check.subarray(0, 12).toString('hex')]);
  for (const path of encryptedFiles) {
    let encrypted = await readFile(join(outputDir, payloadPath(path)));
    if (path.endsWith('.html')) {
      const loader = encrypted.toString('utf8');
      encrypted = Buffer.from(readPayload(loader).page, 'base64');
      equal(loader === renderLoader(template, path, metadata, encrypted), true, `Invalid loader: ${path}`);
    }
    const iv = encrypted.subarray(0, 12).toString('hex');
    if (ivs.has(iv)) throw new Error(`Duplicate encryption IV: ${path}`);
    ivs.add(iv);
    const original = pages.get(path) ?? await readFile(join(root, path));
    equal(decrypt(encrypted, key).equals(original), true, `Decrypted bytes differ: ${path}`);
  }

  console.log(`Verified ${paths.length} source files and ${pages.size} directory pages. No matches for ${count} source phrases.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
