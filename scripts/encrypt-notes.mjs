import { randomBytes } from 'node:crypto';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import {
  checkOutputParent, checkValue, deriveKey, directoryPages, encrypt, iterations, outputDir,
  payloadPath, readSource, readTemplate, renderLoader, runtimeFiles, runtimeSource,
} from './notes/format.mjs';

async function readPassword() {
  if (process.env.NOTES_PASSWORD !== undefined) return process.env.NOTES_PASSWORD;
  if (!process.stdin.isTTY) throw new Error('Provide NOTES_PASSWORD or run in an interactive terminal.');

  const silent = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const terminal = createInterface({ input: process.stdin, output: silent, terminal: true, historySize: 0 });
  const controller = new AbortController();
  terminal.once('SIGINT', () => controller.abort(new Error('Password entry canceled.')));
  terminal.once('close', () => controller.abort(new Error('Password entry closed.')));

  async function prompt(label) {
    process.stderr.write(label);
    try {
      return await terminal.question('', { signal: controller.signal });
    } finally {
      process.stderr.write('\n');
    }
  }

  try {
    const password = await prompt('Notes password: ');
    if (password !== await prompt('Confirm notes password: ')) throw new Error('Passwords did not match.');
    return password;
  } finally {
    terminal.close();
  }
}

async function main() {
  const { root, paths } = await readSource();
  await checkOutputParent();
  const template = await readTemplate();
  const extraPages = directoryPages(paths);
  const salt = randomBytes(16);
  const key = deriveKey(await readPassword(), salt);
  const metadata = { iterations, salt: salt.toString('base64'), check: encrypt(checkValue, key).toString('base64') };

  await rm(outputDir, { recursive: true, force: true });
  await mkdir(outputDir, { recursive: true });
  for (const file of runtimeFiles) await copyFile(runtimeSource(file), join(outputDir, file));

  for (const path of [...paths, ...extraPages.keys()]) {
    const original = extraPages.get(path) ?? await readFile(join(root, path));
    const bytes = encrypt(original, key);
    const destination = join(outputDir, payloadPath(path));
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, path.endsWith('.html') ? renderLoader(template, path, metadata, bytes) : bytes);
  }

  console.log(`Encrypted ${paths.length} source files and ${extraPages.size} directory pages into public/notes/field-manual/.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
