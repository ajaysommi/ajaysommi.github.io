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
  var VERSION = '4';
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
  var JUST = 'site-lang-chose', chose = false;
  try { chose = asked === saved && known(saved) && sessionStorage.getItem(JUST) === saved; sessionStorage.removeItem(JUST); } catch (e) {}
  // Only Sommiville asks (the classic site and the other pages load as they
  // always did, in the language chosen there). Phones, and phones on their
  // side, are left exactly as before: English, and nothing to choose.
  var small = matchMedia('(max-width: 719px), (hover: none), (pointer: coarse)').matches;
  var townPage = !root.classList.contains('classic') && !!document.querySelector('#pageLoader .town-paint-paper');
  var desktop = matchMedia('(min-width: 720px) and (hover: hover) and (pointer: fine)');
  var canPick = function () { return townPage && window.self === window.top && desktop.matches; };
  // A saved preference is for the other pages. A fresh desktop visit
  // always asks, except for explicit links and an in-town language switch.
  var forcePick = canPick() && !known(asked) && !chose;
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
  // Lines are translated as a pair where a painted sign spans two rows.
  var signCopy = {
    "Welcome to": ["Te damos la bienvenida a", "Bienvenue à", "Willkommen in", "स्वागत है", "欢迎来到"],
    "POP. 1": ["HAB. 1", "1 HAB.", "1 EINW.", "आबादी १", "人口 1"],
    "WELCOME": ["CENTRO DE", "CENTRE", "BESUCHER", "स्वागत", "游客"],
    "CENTER": ["BIENVENIDA", "D’ACCUEIL", "ZENTRUM", "केंद्र", "中心"],
    "SERVICE": ["SERVICIO", "ATELIER", "WERKSTATT", "सर्विस", "维修服务"],
    "CLASSIC LINE": ["LÍNEA CLÁSICA", "LIGNE CLASSIQUE", "KLASSIKLINIE", "क्लासिक लाइन", "经典专线"],
    "to the Classic Portfolio": ["al portafolio clásico", "vers le portfolio classique", "zum klassischen Portfolio", "क्लासिक पोर्टफ़ोलियो तक", "前往经典作品集"],
    "BUS": ["BUS", "BUS", "BUS", "बस", "公交"],
    "ROUTE C": ["RUTA C", "LIGNE C", "LINIE C", "मार्ग C", "C 线"],
    "Classic": ["Portafolio", "Portfolio", "Klassisches", "क्लासिक", "经典"],
    "Portfolio ↗": ["clásico ↗", "classique ↗", "Portfolio ↗", "पोर्टफ़ोलियो ↗", "作品集 ↗"],
  };
  function translateSigns() {
    var column = ['es', 'fr', 'de', 'hi', 'zh'].indexOf(applied);
    if (column < 0) return;
    var signs = document.querySelectorAll('.tw-scene text[data-sign-width]');
    signs.forEach(function (sign) {
      var key = sign.dataset.signSource || sign.textContent;
      sign.dataset.signSource = key;
      var translation = signCopy[key][column];
      if (key === 'CLASSIC LINE' && applied === 'es') {
        sign.replaceChildren();
        translation.split(' ').forEach(function (word, index) {
          var line = document.createElementNS(SVGNS, 'tspan');
          line.setAttribute('x', sign.getAttribute('x'));
          line.setAttribute('dy', index ? '8.5' : '-1');
          line.textContent = word;
          sign.appendChild(line);
        });
      } else {
        sign.textContent = translation;
      }
    });
    function fit() {
      signs.forEach(function (sign) {
        sign.removeAttribute('textLength');
        var width = Number(sign.dataset.signWidth);
        if (!sign.childElementCount && sign.getComputedTextLength() > width) {
          sign.setAttribute('lengthAdjust', 'spacingAndGlyphs');
          sign.setAttribute('textLength', width);
        }
      });
    }
    fit();
    if (document.fonts) document.fonts.ready.then(fit);
  }
  document.addEventListener('town:signs-mounted', translateSigns);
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
      translateSigns();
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
  var switching = false;
  var returnX = null;
  var stillMotion = function () {
    return matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === 'reduced';
  };
  function languageCover(code) {
    var cover = document.createElement('div');
    cover.className = 'lang-wash';
    cover.setAttribute('aria-hidden', 'true');
    cover.setAttribute('translate', 'no');
    var languages = LANGS.slice();
    var chosen = languages.findIndex(function (item) { return item[0] === code; });
    languages.splice(2, 0, languages.splice(chosen, 1)[0]);
    languages.forEach(function (item) {
      var stroke = document.createElement('div');
      stroke.className = 'lang-stroke';
      var word = document.createElement('span');
      word.lang = item[0];
      word.textContent = item[2];
      if (item[0] === code) word.className = 'lang-ink';
      stroke.appendChild(word);
      cover.appendChild(stroke);
    });
    document.body.appendChild(cover);
    return cover;
  }
  function paintLanguages(cover, entering) {
    if (stillMotion() || !cover.animate) return Promise.resolve();
    var strokes = Array.from(cover.children);
    return Promise.allSettled(strokes.map(function (stroke, i) {
      var side = i % 2 ? -1 : 1;
      var outside = 'translateX(' + (side * 102) + '%)';
      var frames = entering ? [outside, 'translateX(0)'] : ['translateX(0)', 'translateX(' + (-side * 102) + '%)'];
      return stroke.animate(frames.map(function (transform) { return {transform: transform}; }), {
        duration: entering ? 540 : 480,
        delay: (entering ? i : 5 - i) * 58,
        easing: 'cubic-bezier(.58,.04,.26,1)', fill: 'both'
      }).finished;
    }));
  }
  if (chose && canPick() && loader) {
    var clean = new URL(location.href);
    clean.searchParams.delete('lang');
    history.replaceState(history.state, '', clean.href);
    try {
      var position = sessionStorage.getItem('town-lang-x');
      sessionStorage.removeItem('town-lang-x');
      if (position !== null && Number.isFinite(Number(position))) returnX = Number(position);
    } catch (e) {}
    var arrival = languageCover(lang);
    loader.remove();
    root.classList.remove('is-loading');
    Promise.all([bodyReady, within(gate, 3000)]).then(function () {
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { paintLanguages(arrival, false).then(function () { arrival.remove(); }); });
      });
    });
  }
  function switchInTown(card, code) {
    switching = true;
    card.inert = true;
    if (code !== 'en') fetchDict(code).catch(function () {});
    var cover = languageCover(code);
    if (stillMotion()) { reload(code); return; }
    closeCard();
    paintLanguages(cover, true).then(function () { reload(code); });
  }
  var reload = function (code) {
    try { localStorage.setItem(STORE, code); sessionStorage.setItem(JUST, code);
      document.dispatchEvent(new Event('town:save-language-position')); } catch (e) {}
    var u = new URL(location.href); u.searchParams.set('lang', code);
    location.replace(u.href);
  };
  var greeting = null, released = false;
  var fadeOut = function (node, ms) {
    if (!node) return;
    var gone = function () { node.remove(); };
    if (typeof node.animate !== 'function') { gone(); return; }
    var a = node.animate([{ opacity: 0, offset: 1 }], { duration: ms, easing: 'ease', fill: 'forwards' });
    a.onfinish = gone; setTimeout(gone, ms + 200);
  };
  var choose = function (code) {
    if (!canPick() || !known(code)) return;
    var card = document.querySelector('.lang-float');
    if (card && code === lang) { closeCard(); return; }
    if (switching || (!card && released)) return;
    if (card) { switchInTown(card, code); return; }
    // after the loading screen, a change starts the page over in the new language
    if (!loader || !loader.isConnected || loader.classList.contains('is-flying') || (applied && applied !== code) || (lang !== 'en' && code === 'en' && applied)) {
      reload(code); return;
    }
    lang = code; save(code);
    root.classList.add('lang-chosen');
    if (asked === 'pick' && history.replaceState) { var u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(history.state, '', u.href); }
    var translated = within(apply(code), 3000);
    if (!holding) { translated.then(gateDone, gateDone); return; }
    // The loader owns the fill and bounce. Release it after the picker
    // fades, with the chosen language ready for the progress captions.
    released = true;
    picker.style.pointerEvents = 'none';
    fadeOut(picker, 320);
    if (greeting) { greeting.stop(); fadeOut(greeting.el, 320); }
    setTimeout(function () {
      holding = false; root.classList.remove('lang-hold');
      translated.then(gateDone, gateDone);
    }, 340);
  };

  function paintedFlag(code) {
    var red = '#c54f40', gold = '#f4c457', cream = '#fff5db', blue = '#345484';
    var star = 'M0-5 1.2-1.6 4.8-1.5 2 .7 3 4 -0 2-3 4-2 .7-4.8-1.5-1.2-1.6Z';
    var fields = {
      en: '<path fill="' + cream + '" d="M0 0H60V40H0Z"/>' +
        Array.from({ length: 7 }, function (_, i) {
          return '<path transform="translate(0 ' + (4 + i * 5) + ')" stroke="' + red + '" stroke-width="2.6" d="M0 0C22-7 38 7 60 0"/>';
        }).join('') +
        '<path fill="' + blue + '" d="M0 0H26V21Q12 18 0 21Z"/>' +
        '<path stroke="' + cream + '" stroke-width="2" stroke-linecap="round" stroke-dasharray=".1 4" d="M5 6H25M7 9H24M5 12H25M7 15H24M5 18H25"/>',
      es: '<path fill="' + red + '" d="M0 0H60V40H0Z"/><path fill="' + gold + '" d="M0 12C22 5 38 19 60 12V28C38 35 22 21 0 28Z"/>' +
        '<path fill="' + red + '" d="M15 16h8v5q-4 5-8 0zm0-4 2 1 2-2 2 2 2-1-1 3h-6Z"/><path stroke="' + cream + '" d="M19 16v6m-4-3h8m-10-4v7m12-7v7"/>',
      fr: '<path fill="' + cream + '" d="M0 0H60V40H0Z"/><path fill="#36588e" d="M0 0H21Q19 21 21 40H0Z"/><path fill="' + red + '" d="M39 0H60V40H39Q37 19 39 0"/>',
      de: '<path fill="' + red + '" d="M0 0H60V40H0Z"/><path fill="#30323a" d="M0 0H60V15C38 22 22 8 0 15Z"/><path fill="' + gold + '" d="M0 25C22 18 38 32 60 25V40H0Z"/>',
      hi: '<path fill="' + cream + '" d="M0 0H60V40H0Z"/><path fill="#ed9042" d="M0 0H60V15C38 22 22 8 0 15Z"/><path fill="#388557" d="M0 25C22 18 38 32 60 25V40H0Z"/>' +
        '<g stroke="' + blue + '" transform="translate(30 20)"><circle r="4.4" fill="none" stroke-width="1.4"/>' +
        Array.from({length: 12}, function (_, i) { return '<path stroke-width=".38" transform="rotate(' + i * 15 + ')" d="M0-4V4"/>'; }).join('') + '</g>',
      zh: '<path fill="' + red + '" d="M0 0H60V40H0Z"/>' +
        ['13 13 1.22','23 6 .46','27 10 .46','27 16 .46','23 20 .46'].map(function (point) {
          var parts = point.split(' ');
          return '<path fill="' + gold + '" transform="translate(' + parts[0] + ' ' + parts[1] + ') scale(' + parts[2] + ')" d="' + star + '"/>';
        }).join('')
    };
    var svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '0 0 60 40');
    svg.setAttribute('class', 'lang-flag');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = fields[code] + '<path fill="#fff" opacity=".15" d="M5 0H23L14 40H1Z"/><path fill="#423224" opacity=".1" d="M34 0Q41 20 34 40H44Q48 20 43 0Z"/>';
    return svg;
  }

  function languageButtons(current) {
    var choices = document.createElement('div');
    choices.className = 'lang-marks';
    LANGS.forEach(function (language) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'lang-entry';
      button.lang = button.dataset.lang = language[0];
      button.append(paintedFlag(language[0]), language[1]);
      if (language[0] === current) button.setAttribute('aria-current', 'true');
      button.addEventListener('click', function () { choose(language[0]); });
      choices.appendChild(button);
    });
    return choices;
  }
  var buildPicker = function () {
    var p = document.createElement('div');
    p.className = 'lang-pick';
    p.setAttribute('role', 'group');
    p.setAttribute('aria-label', 'Choose a language');
    p.setAttribute('data-i18n-skip', '');
    var marks = languageButtons();
    var buttons = marks.children;
    // Send opposite corners together, then deal out the other four.
    var remaining = [buttons[1], buttons[2], buttons[4], buttons[5]];
    var delay = 100;
    while (remaining.length) {
      var index = Math.floor(Math.random() * remaining.length);
      var button = remaining.splice(index, 1)[0];
      button.style.setProperty('--launch-delay', delay + 'ms');
      delay += 75;
    }
    p.appendChild(marks);
    return p;
  };
  // A first visit (or a refresh) waits on the mark, the greeting and the
  // picker. Otherwise the loading screen runs as it always has, in the
  // language from before.
  if (loader && forcePick) {
    holding = true;
    root.classList.add('lang-hold');
    picker = buildPicker();
    picker.classList.add('in-step');
    loader.parentNode.insertBefore(picker, loader.nextSibling);
    // Size the ellipse once per resize. Each button can then orbit on
    // the compositor without laying out its flag and label every frame.
    var sizing = new ResizeObserver(function (entries) {
      var rect = entries[0].contentRect;
      if (rect.width && rect.height) {
        var ratio = rect.height * .48 / (rect.width * .4);
        picker.style.setProperty('--orbit-ratio', ratio);
        picker.style.setProperty('--orbit-inverse', 1 / ratio);
      }
    });
    sizing.observe(picker);
    function revealChoices() {
      if (!holding || released || picker.classList.contains('is-ready')) return;
      var paint = getComputedStyle(loader);
      picker.style.setProperty('--mark-water', paint.getPropertyValue('--paint-water').trim() || '#62889a');
      picker.style.setProperty('--mark-moss', paint.getPropertyValue('--paint-moss').trim() || '#718e80');
      picker.style.setProperty('--mark-linen', paint.getPropertyValue('--paint-linen').trim() || 'none');
      picker.classList.add('is-ready');
    }
    // The decorative canvas must never be a dependency of the controls.
    if (typeof window.createTownGreeting === 'function') {
      try { greeting = window.createTownGreeting(revealChoices); } catch (e) {}
    }
    if (greeting) (loader.querySelector('.m-load-bar') || loader).appendChild(greeting.el);
    // Count from the mark's actual entrance, even on a slow first paint.
    var greetingStarted = false;
    // (and if the loading screen ever goes some other way, they go with it)
    var goes = new MutationObserver(function () {
      if (!greetingStarted && holding && !released && loader.classList.contains('is-go')) {
        greetingStarted = true;
        setTimeout(revealChoices, greeting ? 1600 : 0);
        if (greeting) greeting.start(750);
      }
      if (loader.classList.contains('is-smiling') || loader.classList.contains('is-flying') || !loader.isConnected ||
          !root.classList.contains('is-loading')) {
        if (picker && picker.isConnected) fadeOut(picker, 300);
        if (greeting) { greeting.stop(); if (greeting.el.isConnected) fadeOut(greeting.el, 300); }
        sizing.disconnect();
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
  var askAgain = function () {
    if (!canPick() || document.querySelector('.lang-float')) return;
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
    var choices = languageButtons(lang);
    panel.appendChild(choices);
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
    choices.querySelector('[aria-current="true"]').focus({ preventScroll: true });
  };
  function syncPickerAccess() {
    if (!canPick()) {
      closeCard();
      if (holding && !released) {
        if (greeting) { greeting.stop(); greeting.el.remove(); }
        sizing.disconnect(); picker.remove();
        holding = false; released = true;
        root.classList.remove('lang-hold');
        within(apply(lang), 2500).then(gateDone, gateDone);
      }
    }
    var menu = document.getElementById('twMenuPop');
    if (!menu) return;
    var existing = menu.querySelector('.lang-item');
    if (existing && !canPick()) existing.remove();
    if (canPick() && !existing) {
      var item = document.createElement('button');
      item.type = 'button'; item.className = 'lang-item'; item.setAttribute('role', 'menuitem');
      item.innerHTML = '<span class="tw-sh" aria-hidden="true">' + GLOBE.replace(/width="17" height="17" /, '') + '</span>Language';
      item.addEventListener('click', askAgain);
      menu.appendChild(item);
    }
  }
  bodyReady.then(syncPickerAccess);
  desktop.addEventListener('change', syncPickerAccess);

  window.SiteI18N = {
    LANGS: LANGS,
    returnX: returnX,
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
