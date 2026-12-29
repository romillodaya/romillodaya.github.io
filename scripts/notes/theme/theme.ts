// Adds the site's menu, theme and dot drawing to the Field Manual. It runs before the manual's own site.js.
import { startDots } from '../../../app/components/dot-engine';
import { shapeBuilders } from '../../../app/components/dot-shapes';
import { navigation } from '../../../app/components/site-navigation';

const siteRoot = new URL('../../../', (document.currentScript as HTMLScriptElement).src).pathname;
const page = document.documentElement;
const moon = '<path d="M20 15.3A8.5 8.5 0 0 1 8.7 4 8.5 8.5 0 1 0 20 15.3Z"/>';
const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';

/** Keeps the manual on the same theme as the rest of the site. */
function setTheme(dark: boolean, save = false) {
  const theme = dark ? 'dark' : 'light';
  page.dataset.theme = theme;
  try {
    if (save) localStorage.setItem('site-theme', theme);
    localStorage.setItem('fm:theme', JSON.stringify(theme));
  } catch {
    // Storage is blocked. The theme still applies to this page.
  }
}

function savedDark() {
  try {
    return localStorage.getItem('site-theme') === 'dark';
  } catch {
    return false;
  }
}

function make<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className = '', text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function addHeader(main: HTMLElement) {
  const header = make('header', 'site-header');
  const inner = make('div', 'header-inner');
  const name = make('a', 'wordmark', 'Romil Lodaya');
  name.href = siteRoot;
  const nav = make('nav');
  nav.setAttribute('aria-label', 'Primary navigation');
  for (const { href, label } of navigation) {
    const link = make('a', '', label);
    link.href = siteRoot + href.slice(1);
    if (label === 'Field Manual') link.setAttribute('aria-current', 'page');
    nav.appendChild(link);
  }

  const toggle = make('button', 'theme-toggle');
  toggle.type = 'button';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-label', 'Dark mode');
  const showTheme = () => {
    const dark = page.dataset.theme === 'dark';
    toggle.setAttribute('aria-checked', String(dark));
    toggle.title = `Switch to ${dark ? 'light' : 'dark'} theme`;
    toggle.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${dark ? sun : moon}</svg>`;
  };
  toggle.addEventListener('click', () => {
    setTheme(page.dataset.theme !== 'dark', true);
    showTheme();
  });
  showTheme();

  main.id ||= 'main-content';
  main.tabIndex = -1;
  const skip = make('a', 'skip-link', 'Skip to content');
  skip.href = `#${main.id}`;
  for (const part of [name, nav, toggle]) inner.appendChild(part);
  header.appendChild(inner);
  for (const part of [skip, header]) document.body.insertBefore(part, main);
}

/** Puts the title of the first page beside a drawing of the research loop it describes. */
function addHero(main: HTMLElement) {
  const hero = make('div', 'manual-hero');
  const words = make('div');
  const canvas = make('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  main.querySelectorAll(':scope > h1, :scope > .lede, :scope > [data-fm=resume]').forEach((part) => words.appendChild(part));
  hero.appendChild(words);
  hero.appendChild(canvas);
  main.insertBefore(hero, main.firstChild);
  startDots(canvas, [shapeBuilders.loop()]);
}

/** Lets each group in the side menu fold. The group with the open page starts unfolded. */
function foldGroups(side: HTMLElement) {
  const search = side.querySelector('input');
  if (search) search.placeholder = 'Search, or press /';
  for (const group of side.querySelectorAll('nav > div')) {
    const heading = group.querySelector('h4');
    if (!heading) continue;
    const button = make('button', '', heading.textContent ?? '');
    button.type = 'button';
    button.setAttribute('aria-expanded', String(group.querySelector('.cur') !== null));
    button.addEventListener('click', () => button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true')));
    heading.replaceChildren(button);
  }
}

/** Marks the section being read in the list on the right. */
function followSections(contents: HTMLElement) {
  const links = new Map([...contents.querySelectorAll('a')].map((link) => [decodeURIComponent(link.hash.slice(1)), link]));
  const headings = [...document.querySelectorAll('main h2[id]')];
  const update = () => {
    const reached = headings.filter((heading) => heading.getBoundingClientRect().top < innerHeight * .35).at(-1);
    links.forEach((link, id) => {
      if (id === reached?.id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  };
  addEventListener('scroll', update, { passive: true });
  update();
}

setTheme(savedDark());

document.addEventListener('DOMContentLoaded', () => {
  const main = document.querySelector('main');
  if (!main) return;
  addHeader(main);
  if ('home' in document.body.dataset) addHero(main);
});

// The event reaches the window after site.js has built its menus.
window.addEventListener('DOMContentLoaded', () => {
  const side = document.getElementById('side');
  if (side) foldGroups(side);
  const contents = document.getElementById('toc');
  if (contents) followSections(contents);
  document.querySelectorAll<HTMLElement>('[data-fm=sections] .card').forEach((card) => {
    const folder = card.querySelector<HTMLElement>('[data-h]')?.dataset.h?.split('/')[0];
    card.dataset.tint = SECTION_SCENES[folder ?? ''] ?? 'loop';
  });
});

/** Filled in by scripts/notes/theme.mjs. */
declare const SECTION_SCENES: Record<string, string>;
