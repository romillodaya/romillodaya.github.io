/* Field Manual — shared behaviour: navigation, progress, theme, small chart helpers.
   Works from a local server or straight from the file system (no fetch, no build step). */
(function () {
  'use strict';
  var S = document.currentScript;
  var ROOT = S.src.replace(/assets\/site\.js.*$/, '');

  // localStorage can be blocked or empty; every page must still render without it.
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem('fm:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('fm:' + k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem('fm:' + k); } catch (e) {} },
    dump: function () { var o = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf('fm:') === 0 && k.indexOf('fm:undo-') !== 0) o[k] = localStorage.getItem(k); } } catch (e) {} return o; },
    // every stored key starting with one of the prefixes, as raw strings (for undo snapshots)
    grab: function (prefixes) { var o = {}; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); for (var j = 0; j < prefixes.length; j++) if (k.indexOf('fm:' + prefixes[j]) === 0) { o[k] = localStorage.getItem(k); break; } } } catch (e) {} return o; },
    drop: function (o) { Object.keys(o).forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} }); },
    put: function (o) { Object.keys(o).forEach(function (k) { try { localStorage.setItem(k, o[k]); } catch (e) {} }); }
  };

  var theme = LS.get('theme', null);
  if (!theme) { try { theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { theme = 'light'; } }
  document.documentElement.setAttribute('data-theme', theme);

  // The whole site map lives here. Add a page: create the HTML file, add one line.
  var NAV = [
    ['Start here', [
      ['index.html', 'Home', 'map overview progress'],
      ['start/roadmap.html', 'Roadmap', 'curriculum plan phases weeks order'],
      ['start/week-by-week.html', 'Week by week', 'schedule weekly plan hours lectures'],
      ['start/skill-map.html', 'Skill map', 'self assessment know dont know'],
      ['start/cheatsheet.html', 'Numbers to remember', 'cheat sheet formulas rules defaults'],
      ['start/starter-kit.html', 'Starter kit', 'starter project code templates listening tool setup install']]],
    ['Foundations', [
      ['foundations/math.html', 'The math you need', 'linear algebra probability calculus information theory'],
      ['foundations/classical-ml.html', 'Classical ML', 'regression trees clustering pca bias variance cross validation metrics'],
      ['foundations/pytorch.html', 'PyTorch re-entry', 'tensorflow tensors autograd dataloader'],
      ['foundations/deep-learning-core.html', 'Deep learning core', 'backprop initialization normalization regularization loss convolution recurrent']]],
    ['Models', [
      ['models/transformers.html', 'Transformers & tokenization', 'attention bpe rope architecture parameters'],
      ['models/generative.html', 'Generative families', 'autoregressive diffusion flow matching vae gan vq'],
      ['models/audio.html', 'Audio models', 'speech tts asr codec mel whisper encodec rvq'],
      ['models/tts-frontend.html', 'Text, alignment & conditioning', 'tts phoneme g2p normalization duration forced alignment speaker style'],
      ['models/audio-llms.html', 'Audio language models & frontier', 'speech llm full duplex 2026 tokenizer low frame rate'],
      ['models/interpretability.html', 'Understanding a model', 'interpretability probing layers attribution circuits analysis']]],
    ['Training', [
      ['training/recipe.html', 'Recipe & debugging', 'loss curves overfit one batch nan'],
      ['training/optimization.html', 'Optimization & hyperparameters', 'adamw learning rate warmup schedule batch size search'],
      ['training/fine-tuning.html', 'Fine-tuning & customizing', 'lora peft adapters forgetting how much data'],
      ['training/data.html', 'Data', 'splits leakage cleaning datasets manifests augmentation'],
      ['training/gan-training.html', 'Training GANs: vocoders & codecs', 'discriminator feature matching hifi-gan codebook collapse'],
      ['training/diffusion-training.html', 'Training diffusion & flow models', 'noise schedule timestep ema guidance flow matching']]],
    ['Reinforcement learning', [
      ['rl/foundations.html', 'RL foundations', 'mdp value bellman q-learning td exploration bandit'],
      ['rl/policy-gradients.html', 'Policy gradients & PPO', 'reinforce advantage actor critic gae ppo'],
      ['rl/practice.html', 'RL in practice', 'debugging reward design seeds offline imitation model-based self-play'],
      ['rl/language-models.html', 'RL for language models', 'rlhf dpo grpo reward model preference post-training verifiable'],
      ['rl/audio.html', 'RL for speech & audio', 'preference optimization tts dpo reward asr speaker similarity']]],
    ['Compute & scale', [
      ['compute/budgeting.html', 'Compute budgeting', 'cost gpu h100 a100 flops hours price calculator memory'],
      ['compute/scaling-laws.html', 'Scaling laws & data sufficiency', 'chinchilla kaplan learning curve how much data'],
      ['compute/efficiency.html', 'Speed, checkpoints, cloud', 'amp mixed precision compile ddp resume spot profiling slurm multi-node']]],
    ['Evaluation', [
      ['evaluation/principles.html', 'Principles', 'eval design test set baselines slices'],
      ['evaluation/statistics.html', 'Statistics for comparisons', 'confidence interval bootstrap significance sample size seeds'],
      ['evaluation/audio.html', 'Audio evaluation', 'wer mos mushra utmos speaker similarity fad listening test'],
      ['evaluation/human-eval.html', 'Running human evaluations', 'raters crowdsourcing agreement krippendorff mixed effects'],
      ['evaluation/llm.html', 'Language-model evaluation', 'perplexity benchmark judge contamination'],
      ['evaluation/harness.html', 'Build the harness', 'pipeline compare runs leaderboard per item']]],
    ['Research craft', [
      ['craft/approach.html', 'Approaching a problem', 'framing scoping feasibility baseline plan new problem'],
      ['craft/experiment-design.html', 'Experiment design', 'hypothesis ablation baseline should i run decide'],
      ['craft/tracking.html', 'Tracking & reproducibility', 'wandb config hydra seeds git checkpoints'],
      ['craft/papers.html', 'Reading papers', 'arxiv three pass keeping up'],
      ['craft/reading-code.html', 'Reading other people\'s code', 'repository fork codebase debugging adapt'],
      ['craft/working-with-llms.html', 'Working with language models', 'prompting retrieval rag agents coding assistant synthetic data'],
      ['craft/writing.html', 'Writing & LaTeX', 'report memo tables plots overleaf'],
      ['craft/long-projects.html', 'Running a long project', 'milestones de-risk pivot planning status'],
      ['craft/publishing.html', 'Publishing & talks', 'conference review rebuttal venue arxiv slides poster'],
      ['craft/responsible.html', 'Responsible voice work', 'consent licence privacy watermark misuse deepfake biometric'],
      ['craft/taste.html', 'Taste & staying valuable', 'irreplaceable judgment habits career'],
      ['craft/lab-readiness.html', 'Lab readiness & drills', 'interview research engineer implement from scratch practice']]],
    ['Inference', [
      ['inference/inference.html', 'Inference & serving', 'sampling temperature kv cache quantization latency rtf streaming'],
      ['inference/production.html', 'From model to product', 'deployment monitoring drift rollout canary regression']]],
    ['Library', [
      ['library/courses.html', 'Courses & videos', 'stanford cs336 karpathy youtube'],
      ['library/papers.html', 'The paper canon', 'reading list must read'],
      ['library/tools.html', 'Tool stack', 'wandb uv hydra jiwer libraries setup'],
      ['library/glossary.html', 'Glossary', 'terms definitions']]]
  ];
  var PAGES = [];
  NAV.forEach(function (g) { g[1].forEach(function (p) { PAGES.push({ href: p[0], title: p[1], kw: p[2], group: g[0] }); }); });

  var here = location.href.split('#')[0].split('?')[0];
  var REL = here.indexOf(ROOT) === 0 ? here.slice(ROOT.length) : '';
  if (!REL || REL.slice(-1) === '/') REL += 'index.html';
  var IDX = -1;
  PAGES.forEach(function (p, i) { if (p.href === REL) IDX = i; });

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function state(href) {
    if (LS.get('r:' + href, false)) return 2;                      // marked as read
    var p = LS.get('p:' + href, null);                             // [checks ticked, checks on page]
    if (!p || !p[0]) return 0;                                     // opening a page alone does not count
    return p[1] > 0 && p[0] >= p[1] ? 2 : 1;
  }
  var STATE_TXT = ['Not started', 'In progress', 'Done'];
  function dot(href) { var s = state(href), d = el('i', 'st s' + s); d.title = STATE_TXT[s]; return d; }

  function buildSide() {
    var side = el('aside'); side.id = 'side';
    var brand = el('a', 'brand', 'Field Manual'); brand.href = ROOT + 'index.html'; side.appendChild(brand);
    side.appendChild(el('div', 'tag', 'for machine-learning research'));
    var q = el('input'); q.type = 'search'; q.placeholder = 'Search  ( / )'; q.setAttribute('aria-label', 'Search pages and text'); side.appendChild(q);
    var nav = el('nav'); side.appendChild(nav);
    NAV.forEach(function (g) {
      var box = el('div'); box.appendChild(el('h4', null, g[0]));
      g[1].forEach(function (p) {
        var a = el('a', 'nl' + (p[0] === REL ? ' cur' : '')); a.href = ROOT + p[0];
        a.dataset.k = (p[1] + ' ' + p[2] + ' ' + g[0]).toLowerCase(); a.dataset.h = p[0];
        a.appendChild(dot(p[0])); a.appendChild(el('span', null, p[1])); box.appendChild(a);
      });
      nav.appendChild(box);
    });
    q.addEventListener('input', function () {
      var t = q.value.trim().toLowerCase().split(/\s+/);
      nav.querySelectorAll('div').forEach(function (box) {
        var any = false;
        box.querySelectorAll('a').forEach(function (a) {
          var ok = t.every(function (w) { return a.dataset.k.indexOf(w) >= 0; });
          a.style.display = ok ? '' : 'none'; if (ok) any = true;
        });
        box.style.display = any ? '' : 'none';
      });
    });
    var sr = el('div'); sr.id = 'sr'; side.insertBefore(sr, nav);
    function loadIndex(cb) {
      if (window.FM_INDEX) return cb();
      if (loadIndex.busy) return; loadIndex.busy = true;
      var sc = document.createElement('script'); sc.src = ROOT + 'assets/search-index.js?v=3'; sc.onload = cb; sc.onerror = function () { loadIndex.busy = false; }; document.head.appendChild(sc);
    }
    function search() {
      var raw = q.value.trim().toLowerCase(); sr.textContent = '';
      if (raw.length < 3 || !window.FM_INDEX) return;
      var terms = raw.split(/\s+/), hits = [];
      window.FM_INDEX.forEach(function (e) {
        var hay = (e[2] + ' ' + e[4]).toLowerCase(), score = 0, pos = -1;
        for (var i = 0; i < terms.length; i++) { var k = hay.indexOf(terms[i]); if (k < 0) return; if (pos < 0) pos = e[4].toLowerCase().indexOf(terms[i]); score += (e[2].toLowerCase().indexOf(terms[i]) >= 0 ? 5 : 1) + (e[1].toLowerCase().indexOf(terms[i]) >= 0 ? 3 : 0); }
        hits.push([score, e, pos]);
      });
      hits.sort(function (a, b) { return b[0] - a[0]; });
      if (!hits.length) { sr.appendChild(el('div', 'none', 'No text matches.')); return; }
      sr.appendChild(el('h4', null, 'In the text (' + hits.length + ')'));
      hits.slice(0, 8).forEach(function (h) {
        var e = h[1], a = el('a'); a.href = ROOT + e[0] + (e[3] ? '#' + e[3] : '');
        a.appendChild(el('b', null, e[1] + (e[2] ? ' · ' + e[2] : '')));
        var p = Math.max(0, h[2] - 40), snip = (p ? '…' : '') + e[4].slice(p, p + 110) + '…';
        a.appendChild(document.createTextNode(snip)); sr.appendChild(a);
      });
    }
    q.addEventListener('focus', function () { loadIndex(search); });
    q.addEventListener('input', function () { loadIndex(search); search(); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var f = nav.querySelector('a.nl:not([style*="none"])') || sr.querySelector('a'); if (f) location.href = f.href; } });
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); document.body.classList.add('open'); q.focus(); }
      if (e.key === 'Escape') document.body.classList.remove('open');
    });
    var foot = el('div', 'foot');
    var tb = el('button', 'b', theme === 'dark' ? 'Light mode' : 'Dark mode');
    tb.addEventListener('click', function () {
      theme = theme === 'dark' ? 'light' : 'dark'; LS.set('theme', theme);
      document.documentElement.setAttribute('data-theme', theme); tb.textContent = theme === 'dark' ? 'Light mode' : 'Dark mode';
    });
    foot.appendChild(tb); side.appendChild(foot);
    return side;
  }

  function refreshDots() {
    document.querySelectorAll('[data-h]').forEach(function (a) {
      var d = a.querySelector('.st'); if (!d) return; var s = state(a.dataset.h); d.className = 'st s' + s; d.title = STATE_TXT[s];
    });
  }

  function notice(where, text, actions, inside) {
    var old = inside ? where.querySelector('.notice') : (where.nextElementSibling && where.nextElementSibling.classList.contains('notice') ? where.nextElementSibling : null);
    if (old) old.remove();
    var n = el('div', 'notice'); n.setAttribute('role', 'status'); n.appendChild(el('span', null, text));
    actions.forEach(function (a) { var b = el('button', 'b', a[0]); b.type = 'button'; b.addEventListener('click', function () { n.remove(); a[1](); }); n.appendChild(b); });
    if (inside) where.appendChild(n); else where.insertAdjacentElement('afterend', n);
  }

  function initChecks(main) {
    var items = main.querySelectorAll('ul.check > li'), boxes = [], keys = [], bar = null;
    function ticked() { return boxes.filter(function (b) { return b.checked; }).length; }
    function sync() { boxes.forEach(function (b, i) { b.checked = !!LS.get(keys[i], false); b.closest('li').classList.toggle('on', b.checked); }); }
    function save() { LS.set('p:' + REL, [ticked(), boxes.length]); render(); refreshDots(); }
    function button(label, fn) { var b = el('button', null, label); b.type = 'button'; b.addEventListener('click', fn); return b; }
    function render() {
      if (!bar) return;
      var st = state(REL), read = !!LS.get('r:' + REL, false), n = ticked();
      bar.textContent = '';
      bar.appendChild(el('i', 'st s' + st)); bar.appendChild(el('b', null, STATE_TXT[st]));
      if (boxes.length) bar.appendChild(el('span', null, n + ' of ' + boxes.length + ' checks ticked'));
      if (!read && st < 2) bar.appendChild(button('Mark as read', function () { LS.set('r:' + REL, true); render(); refreshDots(); }));
      if (st > 0 || n > 0) bar.appendChild(button('Mark as unread', unread));
    }
    function unread() {
      var n = ticked();
      if (n && !window.confirm('Mark this page as unread?\n\nThis also unticks its ' + n + ' ticked check' + (n > 1 ? 's' : '') + '. You can undo it straight afterwards.')) return;
      var snap = LS.grab(['r:' + REL, 'c:' + REL + ':']);
      LS.drop(snap); sync(); save();
      notice(bar, 'Marked as unread.', [['Undo', function () { LS.put(snap); sync(); save(); }]]);
    }
    items.forEach(function (li) {
      var key = 'c:' + REL + ':' + hash(li.textContent.trim());
      var lab = el('label'), cb = el('input'), sp = el('span'); cb.type = 'checkbox';
      while (li.firstChild) sp.appendChild(li.firstChild);
      lab.appendChild(cb); lab.appendChild(sp); li.appendChild(lab);
      cb.checked = !!LS.get(key, false); li.classList.toggle('on', cb.checked);
      cb.addEventListener('change', function () { if (cb.checked) LS.set(key, true); else LS.del(key); li.classList.toggle('on', cb.checked); save(); });
      boxes.push(cb); keys.push(key);
    });
    var h1 = main.querySelector('h1');
    if (h1 && IDX > 0) {
      bar = el('div', 'pstat'); bar.title = 'Opening a page does not count as reading it. Tick its checks, or mark it as read.';
      h1.insertAdjacentElement('afterend', bar);
    }
    save();
  }

  function slug(s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  function init() {
    var main = document.querySelector('main'); if (!main) return;
    document.body.classList.add('js');
    var bar = el('header'); bar.id = 'bar';
    var mb = el('button', 'b', 'Menu'); mb.addEventListener('click', function () { document.body.classList.toggle('open'); });
    var bt = el('a', null, 'Field Manual'); bt.href = ROOT + 'index.html'; bar.appendChild(mb); bar.appendChild(bt);
    var side = buildSide();
    document.body.insertBefore(side, main); document.body.insertBefore(bar, side);
    main.addEventListener('click', function () { document.body.classList.remove('open'); });

    var h1 = main.querySelector('h1');
    if (h1 && IDX > 0) h1.insertAdjacentElement('beforebegin', el('p', 'crumb', PAGES[IDX].group));

    main.querySelectorAll('table').forEach(function (t) { var w = el('div', 'tw'); t.parentNode.insertBefore(w, t); w.appendChild(t); });
    main.querySelectorAll('a[href^="http"]').forEach(function (a) { a.target = '_blank'; a.rel = 'noopener'; });

    initChecks(main);
    if (IDX > 0) LS.set('last', REL);

    var toc = el('aside'); toc.id = 'toc';
    var hs = main.querySelectorAll('h2');
    if (hs.length > 1) {
      toc.appendChild(el('b', null, 'On this page'));
      hs.forEach(function (h) { if (!h.id) h.id = slug(h.textContent); var a = el('a', null, h.textContent); a.href = '#' + h.id; toc.appendChild(a); });
    }
    document.body.appendChild(toc);

    var rv = document.documentElement.getAttribute('data-reviewed');
    if (rv) {
      var mo = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][parseInt(rv.slice(5), 10) - 1];
      var note = 'Last reviewed ' + mo + ' ' + rv.slice(0, 4) + '.';
      if (document.documentElement.getAttribute('data-volatile')) note += ' This page contains ' + document.documentElement.getAttribute('data-volatile') + ' that change quickly: re-check before relying on them.';
      main.appendChild(el('p', 'small reviewed', note));
    }
    if (IDX >= 0) {
      var pn = el('nav', 'pn'), prev = PAGES[IDX - 1], next = PAGES[IDX + 1];
      [[prev, 'Previous'], [next, 'Next']].forEach(function (x) {
        var a = el(x[0] ? 'a' : 'span'); if (x[0]) { a.href = ROOT + x[0].href; a.appendChild(el('small', null, x[1])); a.appendChild(document.createTextNode(x[0].title)); }
        if (x[1] === 'Next') a.style.textAlign = 'right'; pn.appendChild(a);
      });
      main.appendChild(pn);
    }
    home(main);
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }

  // Home page pieces: section cards with progress, resume link, progress backup.
  function home(main) {
    var cards = main.querySelector('[data-fm=sections]');
    if (cards) NAV.forEach(function (g) {
      var c = el('div', 'card'); c.appendChild(el('h3', null, g[0])); var ul = el('ul');
      g[1].forEach(function (p) {
        if (p[0] === 'index.html') return;
        var li = el('li'), a = el('a'); a.href = ROOT + p[0]; a.dataset.h = p[0]; a.appendChild(dot(p[0])); a.appendChild(el('span', null, p[1])); li.appendChild(a); ul.appendChild(li);
      });
      c.appendChild(ul); cards.appendChild(c);
    });
    var sum = main.querySelector('[data-fm=summary]');
    if (sum) {
      var started = 0, complete = 0, ticks = 0, total = PAGES.length - 1;
      PAGES.forEach(function (p) { if (p.href === 'index.html') return; var st = state(p.href), v = LS.get('p:' + p.href, null); if (st > 0) started++; if (st === 2) complete++; if (v) ticks += v[0]; });
      [[started + ' / ' + total, 'pages started'], [complete + ' / ' + total, 'pages done'], [String(ticks), 'checks ticked']].forEach(function (t) {
        var d = el('div', 'tile'); d.appendChild(el('b', null, t[0])); d.appendChild(el('span', null, t[1])); sum.appendChild(d);
      });
    }
    var res = main.querySelector('[data-fm=resume]'), last = LS.get('last', null);
    if (res && last) PAGES.forEach(function (p) { if (p.href === last) { var a = el('a', null, 'Continue where you left off: ' + p.title + ' →'); a.href = ROOT + p.href; res.appendChild(a); } });
    var rs = main.querySelector('[data-fm=reset]'), nt = main.querySelector('[data-fm=notice]');
    if (rs) rs.addEventListener('click', function () {
      if (!window.confirm('Reset reading progress on every page?\n\nThis clears all ticked checks, every page marked as read, and "continue where you left off". Skill-map ratings, the theme and calculator inputs are kept. You can undo this afterwards.')) return;
      var snap = LS.grab(['p:', 'c:', 'r:', 'last']);
      LS.set('undo-reset', snap); LS.drop(snap); location.reload();
    });
    var undo = LS.get('undo-reset', null);
    if (nt && undo) notice(nt, 'Reading progress was reset.', [['Undo reset', function () { LS.put(undo); LS.del('undo-reset'); location.reload(); }], ['Dismiss', function () { LS.del('undo-reset'); }]], true);
    var ex = main.querySelector('[data-fm=export]'), im = main.querySelector('[data-fm=import]');
    if (ex) ex.addEventListener('click', function () {
      var a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(LS.dump(), null, 1)], { type: 'application/json' }));
      a.download = 'field-manual-progress.json'; a.click();
    });
    if (im) im.addEventListener('change', function () {
      var f = im.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () { try { var o = JSON.parse(r.result); Object.keys(o).forEach(function (k) { if (k.indexOf('fm:') === 0) localStorage.setItem(k, o[k]); }); location.reload(); } catch (e) { alert('That file is not a progress backup.'); } };
      r.readAsText(f);
    });
  }

  // ---------- number formatting ----------
  function num(v) {
    if (!isFinite(v)) return '–'; if (v === 0) return '0';
    var a = Math.abs(v), s = v < 0 ? '-' : '';
    function t(x, u) { return s + (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2)).replace(/\.?0+$/, '') + u; }
    if (a >= 1e12) return t(a / 1e12, 'T'); if (a >= 1e9) return t(a / 1e9, 'B'); if (a >= 1e6) return t(a / 1e6, 'M'); if (a >= 1e4) return t(a / 1e3, 'K');
    if (a >= 100) return s + a.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    if (a >= 0.01) return s + String(+a.toPrecision(3));
    return s + a.toExponential(1).replace('e-', 'e−').replace('.0', '');
  }
  function dur(h) {
    if (!isFinite(h)) return '–';
    if (h < 1 / 60) return (h * 3600).toFixed(0) + ' s'; if (h < 1) return (h * 60).toFixed(0) + ' min';
    if (h < 48) return (h < 10 ? h.toFixed(1) : h.toFixed(0)) + ' h'; return (h / 24).toFixed(1) + ' days';
  }
  function sci(v) { if (!isFinite(v) || v === 0) return '0'; var e = Math.floor(Math.log10(Math.abs(v))), sup = '⁰¹²³⁴⁵⁶⁷⁸⁹'; return (v / Math.pow(10, e)).toFixed(1) + '×10' + String(e).split('').map(function (c) { return c === '-' ? '⁻' : sup[+c]; }).join(''); }
  function usd(v) { if (!isFinite(v)) return '–'; return '$' + (v < 10 ? v.toFixed(2) : v < 1000 ? v.toFixed(0) : num(v)); }

  // ---------- line chart: hairline grid, 2px lines, crosshair + one tooltip for every series ----------
  function ticks(lo, hi, n) {
    var span = hi - lo || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), r = raw / mag;
    var step = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = [];
    for (var v = Math.floor(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toPrecision(12));
    if (out[out.length - 1] < hi - step * 1e-9) out.push(+(out[out.length - 1] + step).toPrecision(12));
    return out;
  }
  function logTicks(lo, hi) {
    var a = Math.floor(Math.log10(lo) + 1e-9), b = Math.ceil(Math.log10(hi) - 1e-9), out = [];
    for (var e = a; e <= b; e++) [1, 2, 5].forEach(function (m) { var v = m * Math.pow(10, e); if ((b - a <= 2 || m === 1) && v >= lo * 0.999 && v <= hi * 1.001) out.push(v); });
    return out;
  }
  function chart(box, o) {
    box.classList.add('chart');
    function draw() {
      var W = Math.max(300, box.clientWidth || 640), H = o.h || 240, m = { l: 52, r: 18, t: o.ylab ? 26 : 10, b: 38 }, pw = W - m.l - m.r, ph = H - m.t - m.b;
      var xs = [], ys = [];
      o.series.forEach(function (s) { s.pts.forEach(function (p) { if (isFinite(p[0]) && isFinite(p[1])) { xs.push(p[0]); ys.push(p[1]); } }); });
      if (!xs.length) { box.textContent = ''; return; }
      var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
      if (o.ymin != null) y0 = o.ymin;
      var xt, yt;
      if (o.logx) { xt = logTicks(x0, x1); } else { xt = ticks(x0, x1, Math.max(3, Math.floor(pw / 90))).filter(function (v) { return v >= x0 - 1e-9 && v <= x1 + 1e-9; }); }
      if (o.logy) { yt = logTicks(y0, y1); if (yt.length) { y0 = Math.min(y0, yt[0]); y1 = Math.max(y1, yt[yt.length - 1]); } }
      else { yt = ticks(y0, y1, 4); y0 = yt[0]; y1 = yt[yt.length - 1]; }
      var fx = o.logx ? Math.log10 : function (v) { return v; }, fy = o.logy ? Math.log10 : function (v) { return v; };
      function X(v) { return m.l + (fx(v) - fx(x0)) / ((fx(x1) - fx(x0)) || 1) * pw; }
      function Y(v) { return m.t + ph - (fy(v) - fy(y0)) / ((fy(y1) - fy(y0)) || 1) * ph; }
      var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (o.label || 'chart').replace(/"/g, '') + '">';
      yt.forEach(function (v) { var y = Y(v).toFixed(1); h += '<line class="g" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (m.l - 8) + '" y="' + (+y + 4) + '" text-anchor="end">' + num(v) + '</text>'; });
      h += '<line class="ax" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + (m.t + ph) + '" y2="' + (m.t + ph) + '"/>';
      xt.forEach(function (v) { h += '<text x="' + X(v).toFixed(1) + '" y="' + (m.t + ph + 15) + '" text-anchor="middle">' + num(v) + '</text>'; });
      if (o.xlab) h += '<text class="t" x="' + (m.l + pw / 2) + '" y="' + (H - 4) + '" text-anchor="middle">' + o.xlab + '</text>';
      if (o.ylab) h += '<text class="t" x="0" y="' + (m.t - 10) + '">' + o.ylab + '</text>';
      h += '<line class="xh" y1="' + m.t + '" y2="' + (m.t + ph) + '"/>';
      o.series.forEach(function (s) {
        var c = 'var(--s' + (s.slot || 1) + ')', d = '';
        s.pts.forEach(function (p, i) { d += (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(Math.max(p[1], y0)).toFixed(1); });
        if (!s.only) h += '<path class="ln" d="' + d + '" stroke="' + c + '"' + (s.dash ? ' stroke-dasharray="5 5"' : '') + '/>';
        if (s.dots) s.pts.forEach(function (p) { h += '<circle class="dot" r="5" cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '" fill="' + c + '"/>'; });
      });
      h += '<rect x="' + m.l + '" y="' + m.t + '" width="' + pw + '" height="' + ph + '" fill="transparent"/></svg>';
      box.innerHTML = h;
      if (o.series.length > 1) {
        var lg = el('div', 'legend');
        o.series.forEach(function (s) { var it = el('span'), k = el('i', s.only ? 'key o' : 'key' + (s.dash ? ' d' : '')); k.style.borderTopColor = k.style.backgroundColor = 'var(--s' + (s.slot || 1) + ')'; if (!s.only) k.style.backgroundColor = ''; it.appendChild(k); it.appendChild(document.createTextNode(s.name)); lg.appendChild(it); });
        box.insertBefore(lg, box.firstChild);
      }
      var tip = el('div', 'tip'); box.appendChild(tip);
      var svg = box.querySelector('svg'), xh = svg.querySelector('.xh'), hit = svg.querySelector('rect');
      var ux = xs.slice().sort(function (a, b) { return a - b; }).filter(function (v, i, a) { return !i || v !== a[i - 1]; });
      function move(ev) {
        var r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W, best = ux[0], bd = 1e99;
        ux.forEach(function (v) { var dd = Math.abs(X(v) - px); if (dd < bd) { bd = dd; best = v; } });
        xh.setAttribute('x1', X(best)); xh.setAttribute('x2', X(best)); xh.style.visibility = 'visible';
        tip.textContent = ''; var head = el('div'); head.appendChild(el('span', null, (o.xlab || 'x') + ': ')); head.appendChild(el('b', null, num(best))); tip.appendChild(head);
        o.series.forEach(function (s) {
          var p = null, pd = 1e99; s.pts.forEach(function (q) { var dd = Math.abs(fx(q[0]) - fx(best)); if (dd < pd) { pd = dd; p = q; } });
          if (!p || Math.abs(X(p[0]) - X(best)) > 6) return;
          var row = el('div'), k = el('i', 'key' + (s.dash ? ' d' : '')); k.style.borderTopColor = 'var(--s' + (s.slot || 1) + ')';
          row.appendChild(k); row.appendChild(el('b', null, num(p[1]) + (o.unit || ''))); row.appendChild(el('span', null, '  ' + s.name)); tip.appendChild(row);
        });
        var left = X(best) / W * r.width + 12; if (left + tip.offsetWidth > r.width) left = X(best) / W * r.width - tip.offsetWidth - 12;
        tip.style.left = Math.max(0, left) + 'px'; tip.style.top = (svg.offsetTop + 8) + 'px'; tip.style.visibility = 'visible';
      }
      hit.addEventListener('pointermove', move);
      hit.addEventListener('pointerleave', function () { tip.style.visibility = 'hidden'; xh.style.visibility = 'hidden'; });
    }
    draw();
    if (window.ResizeObserver && !box._ro) { var w0 = box.clientWidth; box._ro = new ResizeObserver(function () { if (Math.abs(box.clientWidth - w0) > 8) { w0 = box.clientWidth; draw(); } }); box._ro.observe(box); }
    box._draw = draw;
  }

  // Schematic curve sketch (no numbers on purpose): used for the loss-curve gallery.
  function sketch(box, fns) {
    var W = 220, H = 110, m = 14, h = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="schematic loss curve">';
    h += '<line class="ax" x1="' + m + '" x2="' + m + '" y1="6" y2="' + (H - m) + '"/><line class="ax" x1="' + m + '" x2="' + (W - 4) + '" y1="' + (H - m) + '" y2="' + (H - m) + '"/>';
    fns.forEach(function (f, k) {
      var d = '';
      for (var i = 0; i <= 80; i++) { var t = i / 80, y = Math.max(0, Math.min(1, f(t))); d += (i ? 'L' : 'M') + (m + t * (W - m - 8)).toFixed(1) + ',' + (10 + (1 - y) * (H - m - 14)).toFixed(1); }
      h += '<path class="ln" d="' + d + '" stroke="var(--s' + (k + 1) + ')"/>';
    });
    h += '<text x="' + (W - 6) + '" y="' + (H - 2) + '" text-anchor="end">steps →</text></svg>';
    box.classList.add('chart'); box.innerHTML = h;
  }

  window.FM = { LS: LS, notice: notice, ROOT: ROOT, PAGES: PAGES, el: el, num: num, sci: sci, dur: dur, usd: usd, chart: chart, sketch: sketch };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
