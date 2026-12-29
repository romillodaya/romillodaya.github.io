// Validates content/knowledge/domains/*.json and, with --links, every resource URL.
// Usage: node scripts/knowledge/check.mjs [--links] [domain-id ...]
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const contentDir = join(root, 'content/knowledge');
const cacheDir = join(root, 'node_modules/.cache/knowledge-links');
const args = process.argv.slice(2);
const checkLinks = args.includes('--links');
const only = args.filter((arg) => !arg.startsWith('--'));

const kinds = ['concept', 'method', 'model', 'tool', 'problem', 'practice', 'field', 'story', 'people'];
const priorities = ['must', 'should', 'niche', 'fun'];
const types = ['wikipedia', 'paper', 'code', 'course', 'video', 'book', 'article', 'docs', 'dataset', 'demo'];
const userAgent = 'Mozilla/5.0 (compatible; knowledge-link-check/1.0)';
const recheckAfter = 30 * 24 * 60 * 60 * 1000;

const errors = [];
const warnings = [];

const domains = [];
for (const file of (await readdir(join(contentDir, 'domains'))).filter((name) => name.endsWith('.json')).sort()) {
  const id = file.slice(0, -5);
  try {
    const domain = JSON.parse(await readFile(join(contentDir, 'domains', file), 'utf8'));
    if (domain.id !== id) errors.push(`${file}: id must be "${id}"`);
    domains.push(domain);
  } catch (error) {
    if (!only.length || only.includes(id)) errors.push(`${file}: ${error.message}`);
  }
}

const known = new Set();
const owner = new Map();
for (const { id, topics = [] } of domains) {
  for (const topic of topics) {
    if (owner.has(topic.id)) errors.push(`${id}/${topic.id}: already defined in ${owner.get(topic.id)}`);
    owner.set(topic.id, id);
    known.add(topic.id);
  }
}

const text = (value) => typeof value === 'string' && value.trim().length > 0;
const selected = domains.filter(({ id }) => !only.length || only.includes(id));
for (const id of only) if (!domains.some((domain) => domain.id === id)) errors.push(`${id}: no such domain file`);

for (const domain of selected) {
  const at = domain.id;
  for (const field of ['title', 'group', 'intro']) if (!text(domain[field])) errors.push(`${at}: missing ${field}`);
  for (const field of ['startWith', 'evolution', 'openQuestions', 'topics']) {
    if (!Array.isArray(domain[field]) || !domain[field].length) errors.push(`${at}: ${field} must be a non-empty array`);
  }
  for (const id of domain.startWith ?? []) if (!known.has(id)) errors.push(`${at}: startWith has unknown topic "${id}"`);
  for (const entry of domain.evolution ?? []) {
    if (!text(entry.year) || !text(entry.event) || !text(entry.why)) errors.push(`${at}: evolution entries need year, event and why (strings)`);
    if (entry.topic && !known.has(entry.topic)) errors.push(`${at}: evolution has unknown topic "${entry.topic}"`);
  }
  for (const topic of domain.topics ?? []) {
    const where = `${at}/${topic.id}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(topic.id ?? '')) errors.push(`${where}: id must be a lowercase slug`);
    for (const field of ['title', 'what', 'why', 'tryIt']) if (!text(topic[field])) errors.push(`${where}: missing ${field}`);
    if (!kinds.includes(topic.kind)) errors.push(`${where}: kind must be one of ${kinds.join(', ')}`);
    if (!priorities.includes(topic.priority)) errors.push(`${where}: priority must be one of ${priorities.join(', ')}`);
    if (![1, 2, 3, 4].includes(topic.level)) errors.push(`${where}: level must be 1 to 4`);
    if (topic.year !== undefined && !text(topic.year)) errors.push(`${where}: year must be a string`);
    if (topic.added !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(topic.added)) errors.push(`${where}: added must be a date like 2027-01-31`);
    if (topic.deeper !== undefined && !(Array.isArray(topic.deeper) && topic.deeper.every(text))) errors.push(`${where}: deeper must be an array of strings`);
    if (!Array.isArray(topic.links) || topic.links.length < 2) errors.push(`${where}: needs at least 2 links`);
    for (const id of topic.links ?? []) {
      if (id === topic.id) errors.push(`${where}: links to itself`);
      else if (!known.has(id)) errors.push(`${where}: links to unknown topic "${id}"`);
    }
    if (!Array.isArray(topic.resources) || !topic.resources.length) errors.push(`${where}: needs at least 1 resource`);
    for (const resource of topic.resources ?? []) {
      if (!text(resource.title) || !/^https?:\/\//.test(resource.url ?? '')) errors.push(`${where}: resource needs a title and URL`);
      if (!types.includes(resource.type)) errors.push(`${where}: resource type must be one of ${types.join(', ')}`);
    }
  }
}

if (!only.length) {
  for (const path of JSON.parse(await readFile(join(contentDir, 'paths.json'), 'utf8'))) {
    for (const field of ['id', 'title', 'goal']) if (!text(path[field])) errors.push(`paths/${path.id}: missing ${field}`);
    for (const id of path.topics) if (!known.has(id)) errors.push(`paths/${path.id}: unknown topic "${id}"`);
  }
}

const words = (value) => new Set(value.normalize('NFKD').toLowerCase().match(/[a-z0-9]+/g)?.filter((word) => word.length > 2) ?? []);
function titleMatches(ours, actual) {
  const actualWords = words(actual);
  const ourWords = [...words(ours)];
  const shared = ourWords.filter((word) => actualWords.has(word)).length;
  return shared >= Math.min(2, actualWords.size, ourWords.length) && shared / Math.max(1, Math.min(actualWords.size, ourWords.length)) >= 0.4;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function request(url, options = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { redirect: 'follow', ...options, headers: { 'user-agent': userAgent, ...options.headers }, signal: AbortSignal.timeout(15_000) });
      if (![429, 502, 503].includes(response.status) || attempt >= 2) return response;
      await response.body?.cancel();
    } catch (error) {
      if (attempt >= 1) throw error;
    }
    await sleep(2000 * (attempt + 1));
  }
}
const chunk = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

const arxivId = (url) => url.match(/arxiv\.org\/(?:abs|pdf|html)\/([a-z-]+(?:\.[A-Z]{2})?\/\d{7}|\d{4}\.\d{4,5})/)?.[1];
const wikiTitle = (url) => {
  const match = url.match(/^https:\/\/en\.wikipedia\.org\/wiki\/([^#?]+)/);
  return match && decodeURIComponent(match[1]).replaceAll('_', ' ');
};
// Many publishers block scripts, but the DOI in the URL can be looked up in the Crossref registry.
const doi = (url) => {
  const article = url.match(/nature\.com\/articles\/([^/?#]+)/)?.[1];
  return article ? `10.1038/${article}` : decodeURIComponent(url).match(/\/(10\.\d{4,9}\/[^?#]+)/)?.[1].replace(/\/(full|pdf|abstract)$/, '');
};
const videoUrl = (url) => /youtube\.com\/(watch|playlist)|youtu\.be\//.test(url);

// Each checker returns { ok: true, title? }, { ok: false, reason } or { ok: null, reason } when it cannot tell.
async function checkArxiv(urls, save) {
  for (const [index, group] of chunk(urls, 50).entries()) {
    if (index) await sleep(3000);
    try {
      const response = await request(`https://export.arxiv.org/api/query?max_results=100&id_list=${group.map(arxivId).join(',')}`);
      if (!response.ok) throw new Error(`arXiv API ${response.status}`);
      const found = new Map([...(await response.text()).matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, entry]) => [
        arxivId(entry.match(/<id>(.*?)<\/id>/)[1]),
        entry.match(/<title>([\s\S]*?)<\/title>/)[1].replace(/\s+/g, ' ').replaceAll('&amp;', '&'),
      ]));
      for (const url of group) {
        const title = found.get(arxivId(url));
        save(url, title ? { ok: true, title } : { ok: false, reason: 'no such arXiv paper' });
      }
    } catch (error) {
      for (const url of group) save(url, { ok: null, reason: error.message });
    }
  }
}

async function checkWikipedia(urls, save) {
  for (const group of chunk(urls, 50)) {
    try {
      const query = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'pageprops', ppprop: 'disambiguation', titles: group.map(wikiTitle).join('|') });
      const response = await request('https://en.wikipedia.org/w/api.php', { method: 'POST', body: query });
      if (!response.ok) throw new Error(`Wikipedia API ${response.status}`);
      const { query: result } = await response.json();
      const follow = new Map([...(result.normalized ?? []), ...(result.redirects ?? [])].map(({ from, to }) => [from, to]));
      const pages = new Map(result.pages.map((page) => [page.title, page]));
      for (const url of group) {
        let title = wikiTitle(url);
        for (let hops = 0; follow.has(title) && hops < 4; hops++) title = follow.get(title);
        const page = pages.get(title);
        if (!page || page.missing) save(url, { ok: false, reason: 'no such Wikipedia page' });
        else if (page.pageprops && 'disambiguation' in page.pageprops) save(url, { ok: false, reason: 'is a disambiguation page' });
        else save(url, { ok: true });
      }
    } catch (error) {
      for (const url of group) save(url, { ok: null, reason: error.message });
    }
  }
}

async function checkPage(url) {
  try {
    if (doi(url)) {
      const response = await request(`https://api.crossref.org/works/${encodeURIComponent(doi(url))}`);
      if (response.ok) {
        const { title, subtitle } = (await response.json()).message;
        return { ok: true, title: title?.length ? [title[0], subtitle?.[0]].filter(Boolean).join(': ') : undefined };
      }
      await response.body?.cancel();
    }
    if (videoUrl(url)) {
      const response = await request(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`);
      if (response.ok) return { ok: true, title: (await response.json()).title };
      return [400, 404].includes(response.status) ? { ok: false, reason: 'no such video' } : { ok: null, reason: `YouTube ${response.status}` };
    }
    const response = await request(url, { headers: { accept: 'text/html,*/*' } });
    await response.body?.cancel();
    if (response.ok) return { ok: true };
    return [404, 410].includes(response.status) ? { ok: false, reason: `HTTP ${response.status}` } : { ok: null, reason: `HTTP ${response.status}` };
  } catch (error) {
    const code = error.cause?.code ?? error.name;
    return { ok: code === 'ENOTFOUND' ? false : null, reason: code };
  }
}

if (checkLinks) {
  await mkdir(cacheDir, { recursive: true });
  const caches = new Map();
  for (const { id } of selected) {
    caches.set(id, JSON.parse(await readFile(join(cacheDir, `${id}.json`), 'utf8').catch(() => '{}')));
  }
  const results = new Map();
  const uses = selected.flatMap(({ id, topics = [] }) => topics.flatMap((topic) => (topic.resources ?? []).map((resource) => ({ domain: id, topic: topic.id, ...resource }))));
  for (const { domain, url } of uses) {
    const cached = caches.get(domain)[url];
    if (cached?.ok === true && Date.now() - cached.at < recheckAfter) results.set(url, cached);
  }
  const pending = [...new Set(uses.map(({ url }) => url))].filter((url) => !results.has(url));
  const save = (url, result) => results.set(url, { ...result, at: Date.now() });

  const byHost = new Map();
  for (const url of pending.filter((item) => !arxivId(item) && !wikiTitle(item))) {
    let host;
    try { host = new URL(url).host; } catch { save(url, { ok: false, reason: 'invalid URL' }); continue; }
    byHost.set(host, [...(byHost.get(host) ?? []), url]);
  }
  // Hosts run side by side; each host sees at most four requests at a time.
  await Promise.all([
    checkArxiv(pending.filter(arxivId), save),
    checkWikipedia(pending.filter(wikiTitle), save),
    ...[...byHost.values()].flatMap((queue) => Array.from({ length: 4 }, async () => {
      for (let url = queue.shift(); url; url = queue.shift()) save(url, await checkPage(url));
    })),
  ]);

  for (const { domain, topic, title, url } of uses) {
    const result = results.get(url);
    caches.get(domain)[url] = result;
    if (result.ok === false) errors.push(`${domain}/${topic}: ${url} ${result.reason}`);
    else if (result.ok === null) warnings.push(`${domain}/${topic}: could not verify ${url} (${result.reason})`);
    else if (result.title && !titleMatches(title, result.title)) {
      (arxivId(url) ? errors : warnings).push(`${domain}/${topic}: ${url} is really "${result.title}", listed as "${title}"`);
    }
  }
  for (const [id, cache] of caches) await writeFile(join(cacheDir, `${id}.json`), JSON.stringify(cache));
}

const topicCount = selected.reduce((sum, { topics = [] }) => sum + topics.length, 0);
const resourceCount = selected.reduce((sum, { topics = [] }) => sum + topics.reduce((n, { resources = [] }) => n + resources.length, 0), 0);
for (const warning of warnings) console.warn(`warning  ${warning}`);
for (const error of errors) console.error(`error    ${error}`);
console.log(`${selected.length} areas, ${topicCount} topics, ${resourceCount} resources: ${errors.length} errors, ${warnings.length} warnings.`);
process.exitCode = errors.length ? 1 : 0;
