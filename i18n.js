/* ==========================================================================
   Languages for the whole site (an experiment, kept on its own branch).

   English is written in the pages themselves and is the key to everything:
   each piece of text is looked up as it reads in English, and anything with
   no translation simply stays English. The dictionaries live in i18n/, one
   file per language, and are only fetched once that language is chosen.

   A "piece of text" is the text of an element whose contents are all words
   and inline elements (a paragraph, a button, a heading...), or a run of
   words and inline elements between blocks. Inline elements with words in
   them become numbered tags in the key, so a sentence keeps its bold words
   and links: "Built with <0>C#</0> on Azure". Inline elements without words
   (icons) become <0/>. The translation is laid back over the same elements,
   so their classes, links and listeners stay as they were.

   The artwork (anything inside an <svg>) keeps its own words, and so do the
   recommendations, which stay in the words they were written. English costs
   nothing: none of this runs unless another language is chosen.

   On a page with the loading screen, the screen offers the languages, with
   faint hellos in many more surfacing behind it. The first visit waits there
   for a choice; after that the choice is remembered (?lang=pick asks again).
   A refresh asks again, with nothing marked. Phones skip all of that. Later,
   Language in Sommiville's menu (or the globe on the other pages) opens a
   small card with the same choices.
   ========================================================================== */
(function () {
  'use strict';
  var LANGS = [
    ['en', 'English', 'Hello'],
    ['es', 'Español', 'Hola'],
    ['fr', 'Français', 'Bonjour'],
    ['de', 'Deutsch', 'Hallo'],
    ['hi', 'हिन्दी', 'नमस्ते'],
    ['zh', '中文', '你好'],
  ];
  // what the picker says, in each of its languages, one after another
  var ASK = ['Choose a language', 'Elige un idioma', 'Choisissez une langue', 'Sprache wählen',
    'भाषा चुनें', '选择语言'];
  // and the hellos scattered around it, in many more
  var HELLOS = ['Hello', 'Hola', 'Bonjour', 'Hallo', 'Ciao', 'Olá', 'नमस्ते', 'こんにちは', '你好', '안녕하세요',
    'Привет', 'مرحبا', 'שלום', 'Merhaba', 'Γεια σου', 'Xin chào', 'สวัสดี', 'Halo', 'Hej', 'Ahoj',
    'Salut', 'Jambo', 'Sawubona', 'Kia ora', 'Aloha', 'Selam', 'Cześć', 'Szia', 'Hallå', 'నమస్కారం',
    'வணக்கம்', 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ', 'নমস্কার', 'Mabuhay', 'Sveiki', 'Tere', 'Dia dhuit', 'Salve', 'Dobrý den',
    'Здравейте', 'Բարեւ', 'გამარჯობა', 'Habari', 'Sannu', 'Moïen', 'Hei', 'Labas', 'Bok', 'Kumusta'];
  var VERSION = '3';
  var STORE = 'site-lang';
  var SVGNS = 'http://www.w3.org/2000/svg';
  var root = document.documentElement;
  var here = (document.currentScript && document.currentScript.src) || location.href;
  var base = new URL('i18n/', here);
  var params = new URLSearchParams(location.search);
  var known = function (c) { return LANGS.some(function (l) { return l[0] === c; }); };

  var saved = null;
  try { saved = localStorage.getItem(STORE); } catch (e) {}
  if (!known(saved)) saved = null;
  var asked = params.get('lang');
  // A refresh asks again, fresh, with nothing marked.
  // The reload that follows a choice made in the card doesn't count.
  var JUST = 'site-lang-chose', chose = false, refreshed = false;
  try { chose = sessionStorage.getItem(JUST) === '1'; sessionStorage.removeItem(JUST); } catch (e) {}
  try { refreshed = performance.getEntriesByType('navigation')[0].type === 'reload'; } catch (e) {}
  // Phones (and phones on their side) never get the loading-screen picker:
  // they keep the language from before, or English, and change it in the menu.
  var small = matchMedia('(max-width: 719px), (hover: none) and (pointer: coarse) and (max-height: 520px)').matches;
  var forcePick = !small && (asked === 'pick' || (refreshed && !chose && !known(asked)));
  var lang = known(asked) ? asked : (saved || 'en');

  /* ---------------------------------------------------------------- the engine */
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, CODE: 1, PRE: 1, TEXTAREA: 1, INPUT: 1,
    SELECT: 1, OPTION: 1, IFRAME: 1, CANVAS: 1, VIDEO: 1, AUDIO: 1, KBD: 1, SAMP: 1 };
  var INLINE = { A: 1, ABBR: 1, B: 1, BDI: 1, BDO: 1, BR: 1, CITE: 1, DATA: 1, DFN: 1, EM: 1, I: 1,
    MARK: 1, Q: 1, S: 1, SMALL: 1, SPAN: 1, STRONG: 1, SUB: 1, SUP: 1, TIME: 1, U: 1, VAR: 1, WBR: 1,
    IMG: 1, KBD: 1, CODE: 1, SAMP: 1 };
  var ATTRS = ['aria-label', 'title', 'alt', 'placeholder'];
  var LETTER = /\p{L}/u;
  var norm = function (s) { return s.replace(/\s+/g, ' ').trim(); };
  // elements left exactly as they are: the artwork, our own picker, and
  // anything marked translate="no" (names, the recommendations)
  var skipped = function (el) {
    return el.namespaceURI === SVGNS || SKIP[el.tagName] || el.getAttribute('translate') === 'no' ||
      el.classList.contains('notranslate') || el.hasAttribute('data-i18n-skip') || el.classList.contains('quote-words') ||
      // the recommendations stay in the words their writers chose
      (el.tagName === 'BLOCKQUOTE' && !!el.closest('.rec, .mx-letter, .tw-letter-sheet'));
  };
  var atomic = function (el) {
    return el.namespaceURI === SVGNS || el.tagName === 'IMG' || el.tagName === 'BR' || el.tagName === 'WBR' ||
      el.tagName === 'CODE' || el.tagName === 'KBD' || el.tagName === 'SAMP' || skipped(el);
  };
  var wordy = function (n) {
    if (n.nodeType === 3) return LETTER.test(n.data);
    if (n.nodeType !== 1 || atomic(n)) return false;
    for (var c = n.firstChild; c; c = c.nextSibling) if (wordy(c)) return true;
    return false;
  };
  var inlineOnly = function (el) {
    for (var c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1 && !atomic(c) && !(INLINE[c.tagName] && inlineOnly(c))) return false;
    }
    return true;
  };
  // Inline elements are kept together with the words around them only where
  // they sit in running text (a bold word, a link in a sentence). Where an
  // element's words are all inside its children (a row of labels, a menu of
  // links, a name and a title side by side), each child is its own piece.
  var running = function (nodes) {
    for (var i = 0; i < nodes.length; i++) if (nodes[i].nodeType === 3 && LETTER.test(nodes[i].data)) return true;
    return false;
  };
  // the pieces of text under el: [parent, [its nodes, in order]]
  var scan = function (el, out) {
    if (el.nodeType !== 1 || skipped(el)) return;
    if (inlineOnly(el)) {
      var kids = Array.prototype.slice.call(el.childNodes);
      if (running(kids)) out.push([el, kids]);
      else kids.forEach(function (c) { if (c.nodeType === 1) scan(c, out); });
      return;
    }
    var run = [];
    var flush = function () {
      if (running(run)) out.push([el, run]);
      else run.forEach(function (c) { if (c.nodeType === 1) scan(c, out); });
      run = [];
    };
    for (var c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) run.push(c);
      else if (c.nodeType === 1) {
        if (INLINE[c.tagName] && (atomic(c) || inlineOnly(c))) run.push(c);
        else { flush(); scan(c, out); }
      }
    }
    flush();
  };
  // a piece's key, the elements standing in for its tags, and its outer spaces
  var keyOf = function (nodes) {
    var toks = [];
    var ser = function (list) {
      var s = '';
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c.nodeType === 3) s += c.data;
        else if (c.nodeType === 1) {
          var k = toks.length; toks.push(c);
          s += !atomic(c) && wordy(c) ? '<' + k + '>' + ser(c.childNodes) + '</' + k + '>' : '<' + k + '/>';
        }
      }
      return s;
    };
    var raw = ser(nodes);
    return { key: norm(raw), toks: toks, lead: /^\s/.test(raw) ? ' ' : '', trail: /\s$/.test(raw) ? ' ' : '' };
  };
  // the translation laid over the same elements; false if it doesn't fit them
  var TAG = /<(\d+)\/>|<(\d+)>|<\/(\d+)>/g;
  var fits = function (tr, n) {
    var seen = {}, stack = [], m, count = 0;
    TAG.lastIndex = 0;
    while ((m = TAG.exec(tr))) {
      var i = +(m[1] || m[2] || m[3]);
      if (i >= n) return false;
      if (m[3] !== undefined) { if (stack.pop() !== i) return false; continue; }
      if (seen[i]) return false;
      seen[i] = 1; count++;
      if (m[2] !== undefined) stack.push(i);
    }
    return !stack.length && count === n;
  };
  var lay = function (parent, nodes, k, tr) {
    if (!fits(tr, k.toks.length)) return false;
    var anchor = document.createTextNode('');
    parent.insertBefore(anchor, nodes[0]);
    nodes.forEach(function (c) { if (c.parentNode === parent) parent.removeChild(c); });
    var frag = document.createDocumentFragment(), stack = [frag], last = 0, m;
    var put = function (x) { stack[stack.length - 1].appendChild(typeof x === 'string' ? document.createTextNode(x) : x); };
    if (k.lead) put(k.lead);
    TAG.lastIndex = 0;
    while ((m = TAG.exec(tr))) {
      if (m.index > last) put(tr.slice(last, m.index));
      if (m[1] !== undefined) put(k.toks[+m[1]]);
      else if (m[2] !== undefined) { var t = k.toks[+m[2]]; while (t.firstChild) t.removeChild(t.firstChild); put(t); stack.push(t); }
      else stack.pop();
      last = TAG.lastIndex;
    }
    if (last < tr.length) put(tr.slice(last));
    if (k.trail) put(k.trail);
    parent.replaceChild(frag, anchor);
    return true;
  };

  var dict = null;            // the chosen language's words
  var collecting = null;      // for tools/i18n-extract.js: every key seen
  var observer = null;
  var missed = new Set();     // for tests: English met with no translation
  var lookup = function (key) {
    if (!dict) return null;
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
    missed.add(key); return null;
  };
  var doPiece = function (parent, nodes) {
    var k = keyOf(nodes);
    if (!k.key || !LETTER.test(k.key)) return;
    if (collecting) { collecting.set(k.key, (collecting.get(k.key) || 0) + 1); return; }
    var tr = lookup(k.key);
    if (tr && tr !== k.key) lay(parent, nodes, k, tr);
  };
  var doAttrs = function (el) {
    if (el.closest('[data-i18n-skip], .palette-search')) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (!v || !LETTER.test(v)) continue;
      var key = norm(v);
      if (collecting) { collecting.set(key, (collecting.get(key) || 0) + 1); continue; }
      var tr = lookup(key);
      if (tr && tr !== key && fits(tr, 0)) el.setAttribute(ATTRS[i], tr);
    }
  };
  /* The motto that lights up word by word (its script keeps hold of the word
     spans) is looked up as one sentence, and the translation is shared out
     over the same spans, in order, so they still light up one after another. */
  var doWords = function (q) {
    var spans = q.querySelectorAll(':scope > span');
    var key = norm(q.textContent);
    if (!spans.length || !LETTER.test(key)) return;
    if (collecting) { collecting.set(key, (collecting.get(key) || 0) + 1); return; }
    var tr = lookup(key);
    if (!tr || tr === key || q.dataset.i18nWords === tr) return;
    var spaced = /\s/.test(tr);
    var parts = spaced ? tr.split(/\s+/) : Array.from(tr);
    var n = spans.length;
    spans.forEach(function (sp, i) {
      sp.textContent = parts.slice(Math.floor(i * parts.length / n), Math.floor((i + 1) * parts.length / n)).join(spaced ? ' ' : '');
    });
    if (!spaced) Array.prototype.forEach.call(q.childNodes, function (c) { if (c.nodeType === 3) c.data = ''; });
    q.dataset.i18nWords = tr;
  };
  var doTree = function (top) {
    var pieces = [];
    scan(top, pieces);
    pieces.forEach(function (p) { doPiece(p[0], p[1]); });
    if (top.querySelectorAll) Array.prototype.forEach.call(top.querySelectorAll('.quote-words'), doWords);
    if (top.nodeType === 1) {
      if (top.hasAttribute && ATTRS.some(function (a) { return top.hasAttribute(a); })) doAttrs(top);
      var withAttrs = top.querySelectorAll('[aria-label],[title],[alt],[placeholder]');
      for (var i = 0; i < withAttrs.length; i++) doAttrs(withAttrs[i]);
    }
  };
  var doTitle = function () {
    var t = norm(document.title || '');
    if (!t) return;
    if (collecting) { collecting.set(t, (collecting.get(t) || 0) + 1); return; }
    var tr = lookup(t);
    if (tr && tr !== t) document.title = tr;
  };
  // the smallest whole piece of text around a changed node
  var pieceRoot = function (el) {
    while (el.parentElement && el.parentElement !== document.body && !skipped(el.parentElement) && inlineOnly(el.parentElement)) el = el.parentElement;
    return el;
  };
  var inArt = function (el) { return el.namespaceURI === SVGNS || (el.closest && el.closest('svg')); };
  var onMutations = function (list) {
    var roots = new Set();
    list.forEach(function (m) {
      var t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!t || inArt(t)) return;
      if (m.type === 'attributes') { doAttrs(t); return; }
      if (m.type === 'characterData') { roots.add(pieceRoot(t)); return; }
      m.addedNodes.forEach(function (n) {
        if (n.nodeType === 1 && inArt(n)) return;
        roots.add(n.nodeType === 1 ? pieceRoot(n) : pieceRoot(t));
      });
    });
    roots.forEach(function (r) { if (r.isConnected) doTree(r); });
    if (observer) observer.takeRecords();   // our own changes
  };
  var watch = function () {
    if (observer || !document.body) return;
    observer = new MutationObserver(onMutations);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    var t = document.querySelector('title');
    if (t) new MutationObserver(doTitle).observe(t, { childList: true, characterData: true, subtree: true });
  };

  var loading = {};
  var fetchDict = function (code) {
    if (!loading[code]) {
      loading[code] = fetch(new URL(code + '.json?v=' + VERSION, base).href)
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    }
    return loading[code];
  };
  var bodyReady = new Promise(function (done) {
    if (document.readyState !== 'loading') done();
    else document.addEventListener('DOMContentLoaded', done, { once: true });
  });
  var applied = null;
  // Lays a language over the page (from English: switching between two
  // others goes through a reload, see choose()).
  var apply = function (code) {
    if (code === 'en') return Promise.resolve();
    if (applied === code) return Promise.resolve();
    return Promise.all([fetchDict(code), bodyReady]).then(function (r) {
      if (applied || code !== lang) return;
      dict = r[0]; applied = code;
      root.lang = code === 'zh' ? 'zh-Hans' : code;
      root.classList.add('lang-' + code);
      doTree(document.body);
      doTitle();
      watch();
    });
  };

  /* --------------------------------------------- the loading screen's picker */
  var loader = document.getElementById('pageLoader');
  var holding = false, gateDone;
  var gate = new Promise(function (done) { gateDone = done; });
  var within = function (p, ms) { return Promise.race([p, new Promise(function (r) { setTimeout(r, ms); })]); };
  var picker = null;
  var save = function (code) { if (known(asked) && !forcePick) return; try { localStorage.setItem(STORE, code); } catch (e) {} };
  var reload = function (code) {
    try { localStorage.setItem(STORE, code); sessionStorage.setItem(JUST, '1'); } catch (e) {}
    var u = new URL(location.href); u.searchParams.delete('lang');
    location.replace(u.href);
  };
  var choose = function (code) {
    if (!known(code)) return;
    var card = document.querySelector('.lang-float');
    if (card && code === lang) { card.remove(); return; }
    // after the loading screen, a change starts the page over in the new language
    if (!loader || !loader.isConnected || loader.classList.contains('is-flying') || (applied && applied !== code) || (lang !== 'en' && code === 'en' && applied)) {
      reload(code); return;
    }
    lang = code; save(code);
    if (picker) picker.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === code)); });
    var done = function () {
      holding = false; root.classList.remove('lang-hold');
      if (forcePick && history.replaceState) { var u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(history.state, '', u.href); }
      gateDone();
    };
    root.classList.add('lang-chosen');
    within(apply(code), 3000).then(done, done);
  };
  // A few hellos at a time, never a crowd: each one surfaces somewhere on the
  // paper, lingers, sinks away, and comes back elsewhere as another language.
  // Five take turns, two seconds apart, so two or three show at once, most of
  // them only half there. On Sommiville they sit under the painted hills.
  var hellos = function () {
    var box = document.createElement('div');
    box.className = 'lang-hellos';
    box.setAttribute('aria-hidden', 'true');
    box.setAttribute('data-i18n-skip', '');
    var vw = window.innerWidth || 1024, vh = window.innerHeight || 800;
    // the middle band holds the mark, the bar and the picker
    var top = 50 - 150 / vh * 100, bottom = 50 + 200 / vh * 100;
    var side = Math.max(22, 330 / vw * 100);
    var pool = HELLOS.slice().sort(function () { return Math.random() - .5; }), next = 0;
    var slots = [];
    var place = function (slot) {
      var word = pool[next++ % pool.length];
      var size = 1.1 + Math.random() * .9;
      // about half the word's width, as a share of the screen, so none runs off an edge
      var half = (Array.from(word).length * 15 * size * .3 + 12) / vw * 100;
      for (var tries = 0; tries < 300; tries++) {
        var x = half + Math.random() * (100 - 2 * half), y = 7 + Math.random() * 86;
        if (Math.abs(x - 50) < side + half * .6 && y > top && y < bottom) continue;
        // well clear of where the others are now
        if (slots.some(function (o) { return o !== slot && o.x != null && Math.hypot((o.x - x) * 1.5, o.y - y) < 26; })) continue;
        break;
      }
      slot.x = x; slot.y = y;
      slot.word.textContent = word;
      slot.el.style.cssText = '--x:' + x.toFixed(1) + '%;--y:' + y.toFixed(1) + '%;--s:' + size.toFixed(2) +
        ';--r:' + (Math.random() * 6 - 3).toFixed(1) + 'deg;--o:' + (.13 + Math.random() * .07).toFixed(2) + ';--d:' + slot.d + 's';
    };
    for (var i = 0; i < 5; i++) {
      var el = document.createElement('span'), word = document.createElement('i');
      el.appendChild(word);
      box.appendChild(el);
      var slot = { el: el, word: word, d: (.3 + i * 2).toFixed(1) };
      slots.push(slot);
      place(slot);
      // while it's out of sight, it moves on (and becomes someone else's hello)
      word.addEventListener('animationiteration', place.bind(null, slot));
    }
    return box;
  };
  var buildPicker = function () {
    var p = document.createElement('div');
    p.className = 'lang-pick';
    p.setAttribute('role', 'group');
    p.setAttribute('aria-label', 'Choose a language');
    p.setAttribute('data-i18n-skip', '');
    var ask = document.createElement('p');
    ask.className = 'lang-ask';
    ASK.forEach(function (a, i) { var s = document.createElement('span'); s.textContent = a; s.lang = LANGS[i][0]; s.style.setProperty('--i', i); ask.appendChild(s); });
    ask.style.setProperty('--n', ASK.length);
    p.appendChild(ask);
    var list = document.createElement('div');
    list.className = 'lang-list';
    LANGS.forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.lang = l[0]; b.lang = l[0]; b.textContent = l[1];
      // nothing marked on the loading screen: every visit starts fresh
      // (the card in the menus marks the current one)
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { choose(l[0]); });
      list.appendChild(b);
    });
    p.appendChild(list);
    return p;
  };
  if (loader && !small && root.classList.contains('is-loading') && !(document.documentElement.dataset.motion === 'reduced' && !forcePick && saved)) {
    holding = forcePick || (!saved && !known(asked));
    if (holding) root.classList.add('lang-hold');
    // under the painted hills where there are some (they come in after, on top)
    var paper = loader.querySelector('.loader-paper');
    if (paper) paper.insertBefore(hellos(), paper.firstChild); else loader.appendChild(hellos());
    picker = buildPicker();
    loader.parentNode.insertBefore(picker, loader.nextSibling);
    // the picker goes as the loading screen does
    // (or with the page itself, where reduced motion skips the smile and the flight)
    var goes = new MutationObserver(function () {
      if (loader.classList.contains('is-smiling') || loader.classList.contains('is-flying') || !loader.isConnected ||
          !root.classList.contains('is-loading')) {
        var gone = picker;
        gone.classList.add('out');
        setTimeout(function () { gone.remove(); }, 600);
        goes.disconnect();
      }
    });
    goes.observe(loader, { attributes: true, attributeFilter: ['class'] });
    goes.observe(root, { attributes: true, attributeFilter: ['class'] });
    if (!holding) within(apply(lang), 2500).then(gateDone, gateDone);
  } else {
    apply(lang).then(gateDone, gateDone);
  }

  /* ------------------------------------------- changing it later, in the menus */
  var GLOBE = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9S9.4 5.5 12 3Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  // a small card with the same choices (the page starts over in the one picked)
  var askAgain = function () {
    if (document.querySelector('.lang-float')) return;
    var card = document.createElement('div');
    card.className = 'lang-float';
    var p = buildPicker();
    p.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
    card.appendChild(p);
    // a tap on the backdrop closes it (not a drag that only ends there)
    var fromBackdrop = false;
    card.addEventListener('pointerdown', function (e) { fromBackdrop = e.target === card; });
    card.addEventListener('click', function (e) { if (e.target === card && fromBackdrop) card.remove(); });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { card.remove(); document.removeEventListener('keydown', esc); } });
    document.body.appendChild(card);
    var on = p.querySelector('[aria-pressed="true"]') || p.querySelector('button');
    if (on) on.focus();
  };
  bodyReady.then(function () {
    // Sommiville keeps it in its menus (the street's bar, and the sheet on
    // phones); the other pages get a globe beside the theme button.
    var town = !!document.getElementById('town');
    var theme = document.getElementById('themeBtn');
    if (theme && !town && !document.getElementById('langBtn')) {
      var b = document.createElement('button');
      b.className = 'icon-btn lang-btn'; b.id = 'langBtn'; b.type = 'button';
      b.setAttribute('aria-label', 'Choose a language'); b.title = 'Choose a language';
      b.innerHTML = GLOBE;
      b.addEventListener('click', askAgain);
      theme.parentNode.insertBefore(b, theme.nextSibling);
    }
    var menu = document.getElementById('twMenuPop');
    if (menu && !menu.querySelector('.lang-item')) {
      var item = document.createElement('button');
      item.type = 'button'; item.className = 'lang-item'; item.setAttribute('role', 'menuitem');
      item.innerHTML = '<span class="tw-sh" aria-hidden="true">' + GLOBE.replace(/width="17" height="17" /, '') + '</span>Language';
      item.addEventListener('click', askAgain);
      menu.appendChild(item);
    }
    var sheet = document.getElementById('mobileSheet');
    if (town && sheet && !sheet.querySelector('.lang-sheet')) {
      var row = document.createElement('a');
      row.href = '#'; row.className = 'lang-sheet'; row.setAttribute('role', 'button');
      row.innerHTML = 'Language<span aria-hidden="true">' + GLOBE.replace(/width="17" height="17"/, 'width="15" height="15"') + '</span>';
      row.addEventListener('click', function (e) {
        e.preventDefault();
        var toggle = document.getElementById('navToggle');
        if (sheet.classList.contains('is-open') && toggle) toggle.click();   // the sheet closes as usual
        askAgain();
      });
      sheet.insertBefore(row, sheet.querySelector('.sheet-cta'));
    }
  });

  window.SiteI18N = {
    LANGS: LANGS,
    get lang() { return lang; },
    get holding() { return holding; },
    // the loading screen waits on this before it lifts
    gate: function () { return gate; },
    choose: choose,
    pick: askAgain,
    // tools/i18n-extract.js: record every piece of text the page shows from now on
    collect: function () {
      collecting = new Map();
      return bodyReady.then(function () { doTree(document.body); doTitle(); watch(); });
    },
    collected: function () { return collecting ? Array.from(collecting.keys()) : []; },
    // what the chosen language had no words for (for tests)
    missed: function () { return Array.from(missed); },
    // a single string in the chosen language (or as it is), for script that writes its own words
    t: function (text) { var tr = lookup(norm(String(text))); return tr && fits(tr, 0) ? tr : text; },
    // the key a piece of an element would be looked up by (for tests)
    keyFor: function (el) { return keyOf(Array.prototype.slice.call(el.childNodes)).key; },
  };
})();
