(() => {
  const root = new URL('.', document.currentScript.src);
  const pageUrl = new URL(location.href);
  const storageKey = `private-notes:${root.pathname}`;
  const payload = JSON.parse(document.querySelector('#notes-payload').textContent);
  const form = document.querySelector('#unlock');
  const input = document.querySelector('#password');
  const submit = document.querySelector('#submit');
  const remember = document.querySelector('#remember');
  const status = document.querySelector('#status');
  const subtle = globalThis.crypto?.subtle;
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const salt = fromBase64(payload.salt);
  const keyPrefix = `${payload.salt}:`;

  function fromBase64(value) {
    return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
  }

  function getStored(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function storeKey(value) {
    try {
      if (value) localStorage.setItem(storageKey, value);
      else localStorage.removeItem(storageKey);
    } catch {
      // The current page still works when browser storage is unavailable.
    }
    return getStored(storageKey);
  }

  function forget(event) {
    event.preventDefault();
    storeKey(null);
    location.reload();
  }

  const theme = getStored('romil-theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  document.querySelector('#forget').addEventListener('click', forget);

  if (!subtle) {
    status.textContent = 'Open this page over HTTPS to unlock it.';
    return;
  }

  function importKey(bytes) {
    return subtle.importKey('raw', bytes, 'AES-GCM', false, ['decrypt']);
  }

  async function deriveBytes(password) {
    const material = await subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await subtle.deriveBits({
      name: 'PBKDF2', hash: 'SHA-256', salt, iterations: payload.iterations,
    }, material, 256));
  }

  function decrypt(key, bytes) {
    return subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12));
  }

  async function checkKey(key) {
    const text = decoder.decode(await decrypt(key, fromBase64(payload.check)));
    if (text !== 'Private notes key check v1') throw new Error('Invalid key check');
  }

  async function decryptFile(key, path) {
    const url = new URL(path, root);
    url.searchParams.set('v', payload.salt);
    const response = await fetch(url);
    if (!response.ok) throw new Error('Encrypted file unavailable');
    return decrypt(key, new Uint8Array(await response.arrayBuffer()));
  }

  function addMeta(page, name, content) {
    const meta = page.createElement('meta');
    meta.name = name;
    meta.content = content;
    page.head.prepend(meta);
  }

  function originalAsset(page, selector, attribute, filename) {
    const url = new URL(filename, root);
    const entry = [...page.querySelectorAll(selector)].find((element) => {
      const original = new URL(element.getAttribute(attribute), pageUrl);
      return original.origin === url.origin && original.pathname === url.pathname;
    });
    if (!entry) throw new Error('Missing shared asset');
    return entry;
  }

  async function renderPage(key, rememberValue) {
    const [html, css, js, index] = await Promise.all([
      decrypt(key, fromBase64(payload.page)),
      decryptFile(key, 'assets/style.css.enc'),
      decryptFile(key, 'assets/site.js.enc'),
      decryptFile(key, 'assets/search-index.js.enc'),
    ]);
    const page = new DOMParser().parseFromString(decoder.decode(html), 'text/html');
    addMeta(page, 'robots', 'noindex,nofollow');
    addMeta(page, 'referrer', 'no-referrer');

    const styles = page.createElement('style');
    styles.textContent = `${decoder.decode(css)}
      :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
      @media (prefers-reduced-motion: reduce) { #side { transition: none; } }`;
    originalAsset(page, 'link[rel="stylesheet"][href]', 'href', 'assets/style.css').replaceWith(styles);

    // The shared guide script uses its script URL to resolve links from every page.
    const script = originalAsset(page, 'script[src]', 'src', 'assets/site.js');
    const source = decoder.decode(js);
    const scriptReference = 'var S = document.currentScript;';
    if (!source.includes(scriptReference)) throw new Error('Unsupported shared script');
    script.dataset.notesSource = new URL(script.getAttribute('src'), pageUrl).href;
    script.removeAttribute('src');
    script.textContent = source.replace(scriptReference, 'var S = { src: document.currentScript.dataset.notesSource };');

    const indexSource = decoder.decode(index).trim();
    const indexPrefix = 'window.FM_INDEX=';
    if (!indexSource.startsWith(indexPrefix) || !indexSource.endsWith(';')) {
      throw new Error('Unsupported search index');
    }
    window.FM_INDEX = JSON.parse(indexSource.slice(indexPrefix.length, -1));

    for (const link of page.querySelectorAll('a[href]')) {
      const target = new URL(link.getAttribute('href'), pageUrl);
      if (target.origin !== root.origin || !target.pathname.startsWith(root.pathname)
          || target.pathname.endsWith('/') || target.pathname.endsWith('.html')) continue;
      target.pathname += '.enc';
      link.href = target.href;
      link.dataset.notesDownload = '';
    }

    const controls = page.createElement('p');
    const forgetButton = page.createElement('button');
    forgetButton.textContent = 'Forget this device';
    forgetButton.id = 'private-notes-forget';
    forgetButton.className = 'b';
    forgetButton.type = 'button';
    controls.append(forgetButton);

    const downloadStatus = page.createElement('p');
    downloadStatus.id = 'private-notes-download-status';
    downloadStatus.setAttribute('role', 'status');
    (page.querySelector('main') ?? page.body).append(controls, downloadStatus);

    const stored = storeKey(rememberValue);
    document.open();
    document.write(`<!doctype html>\n${page.documentElement.outerHTML}`);
    document.close();

    document.querySelector('#private-notes-forget').addEventListener('click', forget);
    const downloadMessage = document.querySelector('#private-notes-download-status');
    document.addEventListener('click', async (event) => {
      const link = event.target.closest?.('a[data-notes-download]');
      if (!link) return;
      event.preventDefault();
      const filename = new URL(link.href).pathname.split('/').at(-1).slice(0, -4);
      try {
        downloadMessage.textContent = 'Decrypting file…';
        const file = await decryptFile(key, link.href);
        const url = URL.createObjectURL(new Blob([file], { type: 'application/octet-stream' }));
        const download = document.createElement('a');
        download.href = url;
        download.download = decodeURIComponent(filename);
        download.click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
        downloadMessage.textContent = '';
      } catch {
        downloadMessage.textContent = 'Could not download this file.';
      }
    });

    window.addEventListener('storage', (event) => {
      if (stored && (event.key === storageKey || event.key === null) && getStored(storageKey) !== stored) {
        location.reload();
      }
    });
    window.addEventListener('pageshow', (event) => {
      if (event.persisted && (!stored || getStored(storageKey) !== stored)) location.reload();
    });
  }

  function setBusy(busy) {
    submit.disabled = busy;
    form.setAttribute('aria-busy', String(busy));
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setBusy(true);
    status.textContent = 'Unlocking…';
    const password = input.value;
    input.value = '';
    try {
      const bytes = await deriveBytes(password);
      const key = await importKey(bytes);
      try {
        await checkKey(key);
      } catch {
        status.textContent = 'Wrong password';
        input.focus();
        return;
      }
      const saved = remember.checked ? keyPrefix + btoa(String.fromCharCode(...bytes)) : null;
      await renderPage(key, saved);
    } catch {
      status.textContent = 'Could not open this page. Try reloading.';
    } finally {
      setBusy(false);
    }
  });

  async function unlockRemembered() {
    const saved = getStored(storageKey);
    if (!saved?.startsWith(keyPrefix)) return setBusy(false);
    status.textContent = 'Unlocking…';
    try {
      const key = await importKey(fromBase64(saved.slice(keyPrefix.length)));
      await checkKey(key);
      await renderPage(key, saved);
    } catch {
      storeKey(null);
      status.textContent = 'Enter your password to unlock this page.';
    } finally {
      setBusy(false);
    }
  }

  void unlockRemembered();
})();
