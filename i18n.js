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

   On Sommiville, a first visit (or a refresh) waits on the mark alone, with
   a greeting painted on under it, language after language, and the choices
   dabbed on below. Once one is picked they go, and the bar, the smile and
   the flight to the corner run as they always have. After that the choice
   is remembered (?lang=pick asks again), and Language in Sommiville's menu
   opens a small window to change it. The classic site and the other pages
   never ask: they load as they always did, in the language chosen there.
   Phones are left exactly as before.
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
  // Only Sommiville asks (the classic site and the other pages load as they
  // always did, in the language chosen there). Phones, and phones on their
  // side, are left exactly as before: English, and nothing to choose.
  var small = matchMedia('(max-width: 719px), (hover: none) and (pointer: coarse) and (max-height: 520px)').matches;
  var townPage = !root.classList.contains('classic') && !!document.querySelector('#pageLoader .town-paint-paper');
  var forcePick = townPage && !small && (asked === 'pick' || (refreshed && !chose && !known(asked)));
  var lang = known(asked) ? asked : small ? 'en' : (saved || 'en');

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
  var greeting = null, released = false;
  var fadeOut = function (node, ms) {
    if (!node) return;
    var gone = function () { node.remove(); };
    if (typeof node.animate !== 'function') { gone(); return; }
    var a = node.animate([{ opacity: getComputedStyle(node).opacity }, { opacity: 0 }], { duration: ms, easing: 'ease', fill: 'forwards' });
    a.onfinish = gone; setTimeout(gone, ms + 200);
  };
  var choose = function (code) {
    if (!known(code)) return;
    var card = document.querySelector('.lang-float');
    if (card && code === lang) { closeCard(); return; }
    if (holding && released) return;
    // after the loading screen, a change starts the page over in the new language
    if (!loader || !loader.isConnected || loader.classList.contains('is-flying') || (applied && applied !== code) || (lang !== 'en' && code === 'en' && applied)) {
      reload(code); return;
    }
    lang = code; save(code);
    if (picker) picker.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === code)); });
    root.classList.add('lang-chosen');
    if (forcePick && history.replaceState) { var u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(history.state, '', u.href); }
    var translated = within(apply(code), 3000);
    if (!holding) { translated.then(gateDone, gateDone); return; }
    // The picker and the greeting go; then the bar comes up and fills, as it
    // always has, and the loading screen carries on from there (script.js
    // waits on the gate: the bar, then the smile and the flight to the corner).
    released = true;
    if (picker) { picker.style.pointerEvents = 'none'; fadeOut(picker, 320); }
    if (greeting) { greeting.stop(); fadeOut(greeting.el, 320); }
    setTimeout(function () {
      holding = false; root.classList.remove('lang-hold');
      var line = loader.querySelector('.m-load-line');
      var still = matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === 'reduced';
      var filled = new Promise(function (r) {
        if (!line || still) { r(); return; }
        if (typeof line.animate === 'function') line.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
        line.addEventListener('animationend', function (e) { if (e.target === line) r(); });
        setTimeout(r, 1900);
      });
      Promise.all([translated, filled]).then(gateDone, gateDone);
    }, 340);
  };

  /* The greeting: a word painted on under the mark while the loading screen
     waits for a choice. A brush works through it a letter at a time, in the
     bar's paint (its pigments, on the same linen). The word rests, an eraser
     rubs it out from the end back to the start, and the next one is painted:
     howdy, then hola, salut, hallo... and greetings on the second time round.
     The picker's line follows along in the same language. */
  var GREET = [['en', 'Howdy'], ['es', 'Hola'], ['fr', 'Salut'], ['de', 'Hallo'], ['hi', 'नमस्ते'], ['zh', '你好'],
    ['en', 'Greetings'], ['es', 'Saludos'], ['fr', 'Bonjour'], ['de', 'Guten Tag'], ['hi', 'नमस्कार'], ['zh', '您好']];
  // letters as they're written: a Devanagari consonant with a virama joins the next
  var letters = function (word) {
    var out = [];
    var parts = typeof Intl !== 'undefined' && Intl.Segmenter
      ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word), function (s) { return s.segment; })
      : Array.from(word);
    parts.forEach(function (p) {
      var last = out[out.length - 1];
      if (last && /्$/.test(last)) out[out.length - 1] = last + p; else out.push(p);
    });
    return out;
  };
  var NS = 'http://www.w3.org/2000/svg';
  var svgEl = function (tag, attrs) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };
  var greeter = function (onWord) {
    var box = document.createElement('span');
    box.className = 'lang-greet';
    box.setAttribute('aria-hidden', 'true');
    box.setAttribute('data-i18n-skip', '');
    var n = 0, timer = 0, stopped = false, word = null;
    // The word sits centred on the bar, its baseline a little below it, so
    // its tall letters stop just short of the mark.
    var SIZE = 60, BRUSH = Math.round(SIZE / 4), H = 2 * SIZE, BASE = SIZE + 31, PAD = 14;
    // the linen the bar's paint sits on, if the painted loader has laid it out
    var linen = function () {
      var host = box.closest('.page-loader') || document.documentElement;
      var m = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(getComputedStyle(host).getPropertyValue('--paint-linen') || '');
      return m ? m[1] : null;
    };
    /* How much painting a letter takes, measured on a hidden canvas in the
       face the visitor actually has: its ink, and how far the brush must
       travel along its edges to cover it. The pace comes from those, so an
       H, an i, a 你 and a स्ते all go at the same steady hand, rather than
       some popping in and others dragging. */
    var gauge = document.createElement('canvas'), gc = null;
    try { gc = gauge.getContext('2d', { willReadFrequently: true }); } catch (e) {}
    var measure = function (ch, code, w, family) {
      if (!gc) return null;
      try {
        var cw = Math.ceil(w + BRUSH * 2 + 8), chh = Math.ceil(SIZE * 1.8), bx = BRUSH + 4, by = Math.round(SIZE * 1.3);
        gauge.width = cw; gauge.height = chh;
        gauge.setAttribute('lang', code);
        var ink = function (L) {
          gc.globalCompositeOperation = 'source-over';
          gc.clearRect(0, 0, cw, chh);
          gc.font = '800 ' + SIZE + 'px ' + family;
          gc.fillStyle = gc.strokeStyle = '#000';
          if (L === 0) gc.fillText(ch, bx, by);
          else {
            gc.lineWidth = BRUSH; gc.lineCap = 'round'; gc.lineJoin = 'round';
            gc.setLineDash([L, 9999]);
            gc.strokeText(ch, bx, by);
            gc.setLineDash([]);
            gc.globalCompositeOperation = 'destination-in';
            gc.fillText(ch, bx, by);
          }
          var d = gc.getImageData(0, 0, cw, chh).data, c = 0;
          for (var i = 3; i < d.length; i += 4) if (d[i] > 127) c++;
          return c;
        };
        var area = ink(0);
        if (!area) return null;
        var lo = 4, hi = 900;
        if (ink(hi) < area * .97) return { area: area, run: hi };
        for (var k = 0; k < 8; k++) { var mid = (lo + hi) / 2; if (ink(mid) >= area * .97) hi = mid; else lo = mid; }
        return { area: area, run: Math.ceil(hi) };
      } catch (e) { return null; }
    };
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var paint = function () {
      if (stopped) return;
      var g = GREET[n++ % GREET.length], id = 'lg' + n;
      if (word) word.remove();
      word = document.createElement('span');
      word.className = 'lg-word';
      var svg = svgEl('svg', { class: 'lg-svg', height: H, 'font-size': SIZE, 'font-weight': 800 });
      svg.setAttribute('lang', g[0]);
      var defs = svgEl('defs', {});
      svg.appendChild(defs);
      word.appendChild(svg);
      box.appendChild(word);
      var family = getComputedStyle(svg).fontFamily || 'Nunito, sans-serif';
      // set out the letters (each its own piece, so each can be painted in turn)
      var x = PAD, parts = letters(g[1]).map(function (p) {
        // (a space on its own measures as nothing in SVG, so it gets a word space)
        if (!p.trim()) { x += SIZE * .26; return { ch: p, x: x, w: 0, gap: true }; }
        var t = svgEl('text', { x: x, y: BASE });
        t.textContent = p;
        svg.appendChild(t);
        var w = t.getComputedTextLength();
        var at = x;
        x += w;
        t.remove();
        return { ch: p, x: at, w: w, gap: false };
      });
      var W = x + PAD;
      svg.setAttribute('width', W);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      // one coat across the word: the bar's pigments, and its linen over them
      var grad = svgEl('linearGradient', { id: id + 'p', gradientUnits: 'userSpaceOnUse', x1: PAD, y1: 0, x2: W - PAD, y2: 0 });
      ['--stroke-0', '--stroke-1', '--stroke-2'].forEach(function (v, i) {
        var s = svgEl('stop', { offset: i / 2 });
        s.setAttribute('style', 'stop-color: var(' + v + ', var(--ink))');
        grad.appendChild(s);
      });
      defs.appendChild(grad);
      var cloth = linen();
      if (cloth) {
        var pat = svgEl('pattern', { id: id + 'l', patternUnits: 'userSpaceOnUse', width: 192, height: 192 });
        var img = svgEl('image', { width: 192, height: 192 });
        img.setAttribute('href', cloth);
        pat.appendChild(img);
        defs.appendChild(pat);
      }
      // A brush runs along each letter's edges, kept inside the letter, so
      // the paint spreads through it the way the letter goes; the last of it
      // settles in. Each letter takes as long as its painting needs, and the
      // next is begun as this one is finishing.
      var at = 0, end = 0;
      parts.forEach(function (p, i) {
        if (p.gap) { at += 160; return; }
        var m = measure(p.ch, g[0], p.w, family) || { area: p.w * SIZE * .3, run: Math.round(2.2 * (p.w + SIZE / 2)) };
        // (whichever of the two is the bigger job counts for more: a 你 is
        // little travel but a lot of ink)
        var travel = m.run / .3, fill = m.area / 1.4;
        var dur = Math.round(clamp(.7 * Math.max(travel, fill) + .3 * Math.min(travel, fill), 260, 1100));
        var clip = svgEl('clipPath', { id: id + 'c' + i });
        var ct = svgEl('text', { x: p.x, y: BASE });
        ct.textContent = p.ch;
        clip.appendChild(ct);
        defs.appendChild(clip);
        var grp = svgEl('g', { 'clip-path': 'url(#' + id + 'c' + i + ')' });
        [id + 'p', cloth ? id + 'l' : null].forEach(function (fill, layer) {
          if (!fill) return;
          var t = svgEl('text', { x: p.x, y: BASE, class: 'lg-paint' + (layer ? ' lg-grain' : '') });
          t.textContent = p.ch;
          t.style.stroke = t.style.fill = 'url(#' + fill + ')';
          t.style.strokeWidth = BRUSH + 'px';
          t.style.strokeDasharray = m.run + ' ' + (m.run + 9999);
          t.style.setProperty('--run', m.run + BRUSH);
          t.style.animationDuration = dur + 'ms, 260ms';
          t.style.animationDelay = Math.round(at) + 'ms, ' + Math.round(at + dur * .85) + 'ms';
          grp.appendChild(t);
        });
        svg.appendChild(grp);
        end = Math.max(end, at + dur);
        // a hand's pace: not quite even
        at += dur * (.55 + Math.random() * .1);
      });
      if (onWord) onWord(g[0]);
      // the eraser goes at the same speed whatever the word's length
      var erase = Math.round(clamp(W * 3.2, 650, 1300));
      timer = setTimeout(function () {
        word.style.animationDuration = erase + 'ms';
        word.classList.add('is-erasing');
        timer = setTimeout(paint, erase + 180);
      }, end + 1600);
    };
    return {
      el: box,
      start: function (delay) {
        if (stopped) return;
        var nunito = document.fonts && document.fonts.load ? document.fonts.load('800 60px Nunito').catch(function () {}) : Promise.resolve();
        // once the letters can be measured in their own face
        Promise.all([within(nunito, 1500), new Promise(function (r) { setTimeout(r, delay || 0); })]).then(paint);
      },
      stop: function () { stopped = true; clearTimeout(timer); },
    };
  };
  var askIn = function (p) {
    return function (code) { p.querySelectorAll('.lang-ask span').forEach(function (s) { s.classList.toggle('on', s.lang === code); }); };
  };
  // Each choice sits in a stroke of paint, brushed on one after another
  // (three shapes of stroke, so no two neighbours match).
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
    LANGS.forEach(function (l, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.dataset.lang = l[0]; b.lang = l[0];
      b.style.setProperty('--i', i);
      var sw = document.createElement('span'), name = document.createElement('span');
      sw.className = 'lang-sw'; sw.setAttribute('aria-hidden', 'true');
      name.className = 'lang-name'; name.textContent = l[1];
      b.appendChild(sw); b.appendChild(name);
      // nothing marked on the loading screen: every visit starts fresh
      // (the card in the menu marks the current one)
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { choose(l[0]); });
      list.appendChild(b);
    });
    p.appendChild(list);
    return p;
  };
  // A first visit (or a refresh) waits on the mark, the greeting and the
  // picker. Otherwise the loading screen runs as it always has, in the
  // language from before.
  if (loader && townPage && !small && root.classList.contains('is-loading') && (forcePick || (!saved && !known(asked)))) {
    holding = true;
    root.classList.add('lang-hold');
    picker = buildPicker();
    picker.classList.add('in-step');
    loader.parentNode.insertBefore(picker, loader.nextSibling);
    greeting = greeter(askIn(picker));
    (loader.querySelector('.m-load-bar') || loader).appendChild(greeting.el);
    // the mark assembles first
    greeting.start(950);
    // (and if the loading screen ever goes some other way, they go with it)
    var goes = new MutationObserver(function () {
      if (loader.classList.contains('is-smiling') || loader.classList.contains('is-flying') || !loader.isConnected ||
          !root.classList.contains('is-loading')) {
        if (picker && picker.isConnected) fadeOut(picker, 300);
        if (greeting) { greeting.stop(); if (greeting.el.isConnected) fadeOut(greeting.el, 300); }
        goes.disconnect();
      }
    });
    goes.observe(loader, { attributes: true, attributeFilter: ['class'] });
    goes.observe(root, { attributes: true, attributeFilter: ['class'] });
  } else if (loader && root.classList.contains('is-loading')) {
    within(apply(lang), 2500).then(gateDone, gateDone);
  } else {
    apply(lang).then(gateDone, gateDone);
  }

  /* ------------------------------------------- changing it later, in the menu */
  var GLOBE = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9S9.4 5.5 12 3Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  // A small window on Sommiville's postcard paper: the languages in two
  // columns, the current one in a stroke of paint with a tick.
  // (The page starts over in the one picked.)
  var closeCard = function () {};
  var TICK = '<svg class="lang-tick" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.6 6.4 12 13 4.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var askAgain = function () {
    if (document.querySelector('.lang-float')) return;
    var t = window.SiteI18N ? window.SiteI18N.t : function (s) { return s; };
    var card = document.createElement('div');
    card.className = 'lang-float';
    var panel = document.createElement('div');
    panel.className = 'lang-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'langPanelTitle');
    panel.setAttribute('data-i18n-skip', '');
    var head = document.createElement('div');
    head.className = 'lang-head';
    var h = document.createElement('h2');
    h.id = 'langPanelTitle';
    h.textContent = t('Language');
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'lang-x ui-close';
    x.setAttribute('aria-label', t('Close'));
    head.appendChild(h); head.appendChild(x);
    panel.appendChild(head);
    var rows = document.createElement('div');
    rows.className = 'lang-rows';
    LANGS.forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lang-row'; b.dataset.lang = l[0]; b.lang = l[0];
      b.setAttribute('aria-pressed', String(l[0] === lang));
      b.innerHTML = '<span class="lang-sw" aria-hidden="true"></span><span class="lang-label"></span>' + TICK;
      b.querySelector('.lang-label').textContent = l[1];
      b.addEventListener('click', function () { choose(l[0]); });
      rows.appendChild(b);
    });
    panel.appendChild(rows);
    card.appendChild(panel);
    var esc = function (e) { if (e.key === 'Escape') closeCard(); };
    closeCard = function () {
      document.removeEventListener('keydown', esc);
      closeCard = function () {};
      card.classList.add('is-closing');
      setTimeout(function () { card.remove(); }, 200);
    };
    x.addEventListener('click', function () { closeCard(); });
    // a tap on the backdrop closes it (not a drag that only ends there)
    var fromBackdrop = false;
    card.addEventListener('pointerdown', function (e) { fromBackdrop = e.target === card; });
    card.addEventListener('click', function (e) { if (e.target === card && fromBackdrop) closeCard(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(card);
    var on = rows.querySelector('[aria-pressed="true"]') || rows.querySelector('button');
    if (on) on.focus({ preventScroll: true });
  };
  bodyReady.then(function () {
    // Only Sommiville's own menu offers it, and not on phones.
    var menu = document.getElementById('twMenuPop');
    if (townPage && !small && menu && !menu.querySelector('.lang-item')) {
      var item = document.createElement('button');
      item.type = 'button'; item.className = 'lang-item'; item.setAttribute('role', 'menuitem');
      item.innerHTML = '<span class="tw-sh" aria-hidden="true">' + GLOBE.replace(/width="17" height="17" /, '') + '</span>Language';
      item.addEventListener('click', askAgain);
      menu.appendChild(item);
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
