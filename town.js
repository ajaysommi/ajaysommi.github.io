/* ==========================================================================
   AROUND THE BLOCK: what the street does (see town.css).
   On a wide screen the block is the whole page and slides sideways (wheel,
   drag, arrow keys, the edge buttons). Hover anything and everything that
   belongs to that place glows. Click and
   the scene leans in, the story in a card beside it; arrows walk the stops
   in order, Esc or the x steps back. A JM Family car hauler backs up to the
   dealership once the block comes into view. The pointer: the Robotics For All
   rover comes over when it's near its corner (and keeps its distance), the
   Renaissance Jax robot drives over and locks its camera on it, the corner
   camera follows it near the building, and the dish on the lab's roof follows it
   through the sky.
   Also here: the finale at the bottom of the page.
   ========================================================================== */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------- the finale */
  const fin = document.getElementById('finale');
  if (fin) {
    const yr = fin.querySelector('.finale-yr'), ys = yr.dataset.years.split(',');
    let k = 0, timer = 0;
    const roll = () => { k = (k + 1) % ys.length; yr.textContent = ys[k]; yr.classList.remove('roll'); void yr.offsetWidth; yr.classList.add('roll'); };
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { fin.classList.add('in'); if (!reduced && !timer) timer = setInterval(roll, 2200); }
      else { clearInterval(timer); timer = 0; }
    }, { threshold: 0.4 }).observe(fin);
    else fin.classList.add('in');
  }

})();

(function townResume() {
  if (!document.getElementById('town')) return;
  let dialog;
  window.openTownResume = () => {
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'tw-resume-dialog';
      dialog.setAttribute('aria-labelledby', 'twResumeTitle');
      dialog.innerHTML = `
        <div class="tw-resume-header">
          <h2 id="twResumeTitle">Résumé</h2>
          <a href="./Ajay_Sommi_Resume.pdf" download>Download PDF</a>
          <form method="dialog"><button class="tw-resume-close ui-close" type="submit" aria-label="Close résumé" autofocus></button></form>
        </div>
        <div class="tw-resume-page" tabindex="0" aria-label="Résumé preview">
          <img src="assets/images/resume-page.webp" width="1530" height="1980" alt="Ajay Sommi’s résumé. Download the PDF for selectable text."/>
        </div>`;
      dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
      document.body.append(dialog);
    }
    if (dialog.open) return;
    dialog.showModal();
    dialog.querySelector('.tw-resume-page').scrollTop = 0;
  };
})();

(function startTown() {
  'use strict';
  const tw = document.getElementById('town');
  if (!tw) return;
  // Measure each landmark only once the street has a layout. On phones the
  // separate tabbed portfolio can start without building hundreds of hit areas.
  const wide = matchMedia('(min-width: 720px) and (hover: hover) and (pointer: fine)');
  if (!wide.matches) {
    wide.addEventListener('change', startTown, { once: true });
    return;
  }
  const chromium = /Chrome\//.test(navigator.userAgent);
  // This deferred script runs before the loader starts its animation on
  // DOMContentLoaded. Do the one-time SVG layout here so it cannot interrupt
  // the bar or wink, including when a direct language link skips the picker.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NS = 'http://www.w3.org/2000/svg';

  const D = JSON.parse($('#town-data').textContent);
  const scene = $('.tw-scene', tw), stage = $('.tw-stage', tw), panel = $('.tw-panel', tw), inner = $('.tw-panel-in', panel);
  const world = $('.tw-art-ground', scene);
  const label = $('.tw-label', tw), prevB = $('.tw-prev', panel), nextB = $('.tw-next', panel);
  const chips = $$('.tw-chip', tw), hots = $$('.tw-hot', scene);
  // The camera: the block is WORLD units wide and fills the window; it
  // scrolls sideways. The window shows about 640 units top to bottom, so
  // the street and the buildings take up most of it and the sky the rest.
  const WORLD = D.W, BOTTOM = 676;
  let scale = 1, vw = 1200, vh = 600, camX = 0, viewportWidth = 0;
  const measure = () => {
    const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight;
    viewportWidth = w;
    scale = clamp(h / 640, 0.8, 1.7);
    vw = w / scale; vh = h / scale;
    camX = clamp(camX, 0, Math.max(0, WORLD - vw));
  };
  const view = () => [camX, BOTTOM - vh, vw, vh];
  measure();
  // Everyone starts at the visitor center; work is to the left, what I've built to the right.
  const homeX = () => clamp(D.home - vw / 2, 0, Math.max(0, WORLD - vw));
  const returnX = window.SiteI18N?.returnX;
  camX = returnX == null ? homeX() : clamp(returnX, 0, Math.max(0, WORLD - vw));
  // Establish the initial crop while the parent still has display:none.
  // Otherwise every building gets a full SVG layout before the first pan.
  for (const box of $$('.tw-slice[data-bounds]', scene)) {
    const [left, , right] = box.dataset.bounds.split(' ').map(Number);
    if (left >= camX + vw || right <= camX) box.classList.add('tw-culled');
  }
  tw.classList.add('tw-mounted');
  // Localized SVG labels can only be measured once the scene has layout.
  document.dispatchEvent(new Event('town:signs-mounted'));
  document.addEventListener('town:save-language-position', () => {
    try { sessionStorage.setItem('town-lang-x', String(camX)); } catch {}
  });
  let vb = view(), anim = 0, cur = null;
  let focusedPointerMatrix = null;
  const nameOf = (r) => (r.school ? 'University of Florida' : r.short);
  const yy = (r) => r.badge || `’${String(r.year).slice(2)}`;

  /* ---------------------------------------------------------- the two robots */
  // Each lives in its own patch of lawn and never leaves it.
  // They move like something with a little weight: a soft spring toward
  // where they want to be, never faster than an amble.
  const bots = {
    rfa: { el: $('.tw-rover', scene), flip: $('.tw-rover-flip', scene), pin: $('.tw-pin[data-id="rfa"]', scene), x: 930, y: 556, vx: 0, vy: 0, tx: 930, ty: 556, face: -1, idleAt: 0, box: [850, 990, 536, 566], reach: 110, keep: 50, pinDy: -78, k: 5, max: 70, s: 1, tilt: 0 },
    rjax: { el: $('.tw-frc', scene), flip: $('.tw-frc-flip', scene), pin: $('.tw-pin[data-id="rjax"]', scene), x: 632, y: 578, vx: 0, vy: 0, tx: 632, ty: 578, face: 1, idleAt: 0, box: [602, 670, 574, 580], reach: 140, keep: 64, pinDy: -58, k: 3, max: 45, s: 0.78, tilt: 0 }
  };
  const placeBot = (b) => {
    // The frightened rover eventually stays in its corner. Leave its SVG
    // alone once position and tilt have reached the same painted values.
    const position = `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)})`;
    const pose = `scale(${(b.face * b.s).toFixed(3)} ${b.s}) rotate(${b.tilt.toFixed(1)})`;
    if (position !== b.position) {
      b.position = position;
      b.el.setAttribute('transform', position);
      b.pin.setAttribute('transform', `translate(${b.x.toFixed(1)} ${(b.y + b.pinDy).toFixed(1)})`);
    }
    if (pose !== b.pose) {
      b.pose = pose;
      b.flip.setAttribute('transform', pose);
      if (b.num) b.num.setAttribute('transform', `scale(${b.face} 1)`);
    }
  };
  bots.rjax.num = $('.tw-frc-86', scene);
  Object.values(bots).forEach(placeBot);
  // The competition robot's camera: on its target, or on the pointer when close.
  const turret = $('.tw-turret', scene), vision = $('.tw-vision', scene), reticle = $('.tw-reticle', scene);
  const TARGET = [714, 535];
  let aim = TARGET.slice();
  const aimCam = () => {
    const b = bots.rjax, cx = b.x + 23 * b.s * b.face, cy = b.y - 48 * b.s;
    let a = Math.atan2(aim[1] - cy, (aim[0] - cx) * b.face) * 180 / Math.PI;
    a = clamp(a, -55, 55);
    turret.setAttribute('transform', `translate(23 -48) rotate(${a.toFixed(1)})`);
    const ex = cx + 7 * b.s * b.face * Math.cos(a * Math.PI / 180), ey = cy + 7 * b.s * Math.sin(a * Math.PI / 180);
    vision.setAttribute('d', `M${ex.toFixed(1)} ${ey.toFixed(1)} L${aim[0].toFixed(1)} ${aim[1].toFixed(1)}`);
    reticle.setAttribute('transform', `translate(${aim[0].toFixed(1)} ${aim[1].toFixed(1)})`);
  };
  aimCam();
  // Its beam and its targeting box drift, slowly, toward the colour of
  // whatever the pointer is over: a lighter shade of it, so they still show.
  const RJ0 = [31, 209, 42], rjc = RJ0.slice();
  const rgbOf = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  let rjSet = '', overCol = null;
  // a shade of a colour that still stands apart from it: lighter on dark things, deeper on light ones
  const shade = (c) => { const l = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; return l > 0.6 ? c.map((v) => v * 0.62) : c.map((v) => v * 0.6 + 255 * 0.4); };
  // the first solid colour under the pointer (patterns and glows are looked through)
  const colOf = (e) => {
    for (const t of document.elementsFromPoint(e.clientX, e.clientY)) {
      if (t === scene || !scene.contains(t)) break;
      if (t.closest('.tw-rover, .tw-frc, .tw-vision, .tw-reticle, .tw-halo')) continue;
      const h = t.closest('.tw-hot'), id = h && h.dataset.id;
      if (t.tagName === 'image') { if (id && id !== 'rjax' && D.roles[id]) return rgbOf(D.roles[id].tint); continue; }
      const cs = getComputedStyle(t), m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(cs.fill || '');
      if (m && (m[4] === undefined || +m[4] > 0.3) && +cs.opacity > 0.3) return [+m[1], +m[2], +m[3]];
    }
    return null;
  };
  const tintBeam = (dt) => {
    const t = overCol ? shade(overCol) : RJ0;
    const k = Math.min(1, dt * 7);
    for (let i = 0; i < 3; i++) rjc[i] += (t[i] - rjc[i]) * k;
    const c = `rgb(${rjc.map((v) => Math.round(v)).join(',')})`;
    if (c !== rjSet) { rjSet = c; vision.style.stroke = c; reticle.style.setProperty('--rj', c); }
  };

  /* ---------------------------------------------------------- Hunter's lift */
  // Up, a pause, down, a pause; the scissor arms follow the platform, and
  // the HawkEye's two red beacons keep their lasers on the wheel targets.
  const plat = $('.tw-plat', scene), armA = $('.tw-arm-a', scene), armB = $('.tw-arm-b', scene), pivot = $('.tw-pivot', scene), lasers = $$('.tw-laser', scene);
  const BEACONS = [[916 + 75.4 * 0.0745, 370 + 112 * 0.2057], [916 + 75.4 * 0.923, 370 + 112 * 0.2057]], WHEELS = [1032, 1105];
  for (const beam of lasers) {
    const [x, y] = BEACONS[Number(beam.dataset.b)];
    beam.setAttribute('x1', x);
    beam.setAttribute('y1', y);
    beam.setAttribute('x2', WHEELS[Number(beam.dataset.w)]);
  }
  let lastLiftHeight, liftTime = 0;
  const lift = (now) => {
    const t = (now / 1000) % 9, u = t < 3 ? t / 3 : t < 4.5 ? 1 : t < 7.5 ? 1 - (t - 4.5) / 3 : 0;
    const h = Math.round(2200 * (0.5 - 0.5 * Math.cos(Math.PI * u))) / 100;
    if (h === lastLiftHeight) return;
    lastLiftHeight = h;
    const top = 466 - h;
    plat.setAttribute('transform', `translate(0 ${-h})`);
    armA.setAttribute('d', `M1110 474 L1004 ${top.toFixed(1)}`);
    armB.setAttribute('d', `M1004 474 L1110 ${top.toFixed(1)}`);
    pivot.setAttribute('cy', ((474 + top) / 2).toFixed(1));
    const targetY = (445.7 - h).toFixed(2);
    for (const beam of lasers) beam.setAttribute('y2', targetY);
  };
  lift(0);

  /* ---------------------------------------------------------- where things are */
  const pinOf = (id) => (bots[id] ? [bots[id].x, bots[id].y + bots[id].pinDy] : D.pin[id]);
  const zoomOf = (id) => (bots[id] ? [bots[id].x - 120, bots[id].y - 110, 240, 150] : D.roles[id].zoom);

  /* ---------------------------------------------------------- glow */
  // Everything that belongs to a place lights together. A filter redrawn
  // every frame is what makes a zoomed scene crawl (in Safari above all),
  // so the halo comes from a still copy of the place tucked behind it,
  // drawn once. Only the parts that move (the lift, the robots, the dish,
  // the camera, the gator) carry a small live glow of their own.
  const LIVE = { 'p-civic': '.tw-civ-hood', 'p-lid': '.tw-lidflap', tm: '.tw-tm-swirl', hunter: '.tw-plat', rjax: '.tw-frc', rfa: '.tw-rover', fics: '.tw-dish', adt: '.tw-cambody', edu: '.tw-gator', shiva: '.tw-bars' };
  const SKIP = { toyota: '.tw-alarmin, .tw-dooralarm, .tw-door-fractures, .tw-cracks, .tw-carlights, .tw-car-fractures, .tw-adtsticker, .tw-snowimg, .tw-textsnow', 'p-betai': '.tw-tvlcd, .tw-bwcr, .tw-hedge, .tw-winglass, .tw-winsheen', 'p-macbook': '.tw-mac-fire', 'p-civic': '.tw-civ-hood, .tw-civ-bay, .tw-engbay, .tw-civ-dmg', 'p-lid': '.tw-lidflap', 'p-iron': '.tw-hot-tip', tm: '.tw-tm-swirl', hunter: '.tw-plat, .tw-arm-a, .tw-arm-b, .tw-pivot, .tw-laser', rjax: '.tw-frc, .tw-vision, .tw-reticle', rfa: '.tw-rover', fics: '.tw-dish', adt: '.tw-cctv-head, .tw-adtbush, .tw-adt-alarm, .tw-adtsign-lit', jm: '.tw-hazards, .tw-tcars, .tw-snowimg', edu: '.tw-gator, .tw-ripples, .tw-hall-in, .tw-hall-gl, .tw-hall-cr, .tw-hallglow, .tw-snowimg', shiva: '.tw-bars, .tw-bb-beams, .tw-bb-wash' };
  SKIP.hunter += ', .tw-hk-lcd'; SKIP['p-civic'] += ', .tw-snowimg';
  // The flag changes position when the first letter is opened.
  LIVE.recs = '.tw-mb-flag'; SKIP.recs = '.tw-mb-flag';
  const halos = {};
  const stickers = $$('.tw-adtsticker', scene);
  // A filter's region is a box around what it's on; sized as a share of that
  // box, a small or thin thing's glow got cut off square. So each gets its own
  // copy of the filter, sized to it with room to spare, in its own units.
  const defs = $('defs', scene);
  let nf = 0;
  // A thing's box as it is now leaves out what its animations will grow into
  // (Shiva's bars measured while short had their tops cut off flat by their
  // own glow). So the box also takes in each animated part at its full,
  // untransformed size.
  const fullBox = (node, b) => {
    let x0 = b.x, y0 = b.y, x1 = b.x + b.width, y1 = b.y + b.height;
    try {
      const inv = node.getCTM()?.inverse();
      const moving = new Set((node.getAnimations?.({ subtree: true }) || []).map((a) => a.effect?.target).filter((t) => t && t !== node && t.getBBox));
      if (!inv) return b;
      for (const t of moving) {
        const tb = t.getBBox(), m = inv.multiply(t.parentNode.getCTM());
        for (const [px, py] of [[tb.x, tb.y], [tb.x + tb.width, tb.y], [tb.x, tb.y + tb.height], [tb.x + tb.width, tb.y + tb.height]]) {
          const p = new DOMPoint(px, py).matrixTransform(m);
          x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
        }
      }
    } catch (e) { return b; }
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  };
  const fitted = (node, base) => {
    if (node._fit && node._fit[0] === base) return node._fit[1];
    let now = null; try { now = node.getBBox(); } catch (e) {}
    let url = `url(#${base})`;
    if (now && (now.width || now.height)) {
      const b = fullBox(node, now);
      const c = document.getElementById(base).cloneNode(true), m = 28;
      c.id = `${base}-${++nf}`;
      c.setAttribute('filterUnits', 'userSpaceOnUse');
      c.setAttribute('x', (b.x - m).toFixed(1)); c.setAttribute('y', (b.y - m).toFixed(1));
      c.setAttribute('width', (b.width + 2 * m).toFixed(1)); c.setAttribute('height', (b.height + 2 * m).toFixed(1));
      // a big place gets a wider glow, or it's lost along its long edges
      if (Math.max(now.width, now.height) > 300) { const bl = c.querySelector('feGaussianBlur'); if (bl) bl.setAttribute('stdDeviation', '9'); c.setAttribute('x', (b.x - 46).toFixed(1)); c.setAttribute('y', (b.y - 46).toFixed(1)); c.setAttribute('width', (b.width + 92).toFixed(1)); c.setAttribute('height', (b.height + 92).toFixed(1)); }
      defs.appendChild(c);
      url = `url(#${c.id})`;
    }
    node._fit = [base, url];
    return url;
  };
  const hotOf = (id) => hots.find((h) => h.dataset.id === id);
  /* A moving part's glow, baked. A blur over something that moves every
     frame (Hunter's lift, the robots, the dish) is recomputed every frame,
     and Safari couldn't keep up at close range: about 40 fps with Hunter
     open. So the first time a part lights, its silhouette is drawn once,
     blurred and tinted to the numbers in its own glow filter, and the
     picture rides along inside the part. The live filter covers the moment
     until the picture is ready. Parts whose shape changes (Shiva's bars)
     keep the live filter. */
  const BAKE_SKIP = '.tw-bars';
  // (not visibility: a part can be baked while its slice is still hidden off screen)
  const PAINT = ['fill', 'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'display', 'transform', 'transform-origin', 'transform-box'];
  const dataURL = (src) => fetch(src).then((r) => r.blob()).then((b) => new Promise((done, fail) => {
    const fr = new FileReader(); fr.onload = () => done(fr.result); fr.onerror = fail; fr.readAsDataURL(b);
  }));
  // A gaussian blur as three box blurs, over one channel. Beyond the edge is
  // clear, as it is for the filter (repeating the edge drew a faint box
  // around anything that reached it, like the camera's beam).
  const blurAlpha = (a, w, h, sigma) => {
    const n = 3, ideal = Math.sqrt(12 * sigma * sigma / n + 1);
    let lo = Math.floor(ideal); if (lo % 2 === 0) lo--;
    const m = Math.round((12 * sigma * sigma - n * lo * lo - 4 * n * lo - 3 * n) / (-4 * lo - 4));
    const tmp = new Float32Array(a.length);
    const pass = (src, dst, r, horizontal) => {
      const len = horizontal ? w : h, lines = horizontal ? h : w, step = horizontal ? 1 : w, next = horizontal ? w : 1, k = 1 / (2 * r + 1);
      for (let l = 0; l < lines; l++) {
        const o = l * next; let acc = 0;
        for (let i = 0; i <= Math.min(r, len - 1); i++) acc += src[o + i * step];
        for (let i = 0; i < len; i++) {
          dst[o + i * step] = acc * k;
          if (i + r + 1 < len) acc += src[o + (i + r + 1) * step];
          if (i - r >= 0) acc -= src[o + (i - r) * step];
        }
      }
    };
    for (let i = 0; i < n; i++) {
      const r = ((i < m ? lo : lo + 2) - 1) / 2;
      pass(a, tmp, r, true); pass(tmp, a, r, false);
    }
    return a;
  };
  // At rest, and with the part's slice showing: a hidden slice's styles
  // aren't kept up to date, so a part is only read once it's on screen.
  // If the camera has taken it out of view (or it has left the page), the
  // answer is no, and the bake steps aside for the others (see LATER).
  const atRest = (node) => new Promise((done) => {
    const check = () => {
      if (zooming() || scene.classList.contains('tw-moving') || intro) { setTimeout(check, 300); return; }
      if (!node.isConnected || node.closest('.tw-culled')) { done(false); return; }
      requestAnimationFrame(() => setTimeout(() => done(true), 0));
    };
    check();
  });
  const LATER = {};
  /* The blur, the tint and the picture's encoding are the heavy part of a
     bake (a tenth of a second and more on a slow machine), so they run in a
     worker, off the page's own thread: on the page only the part is copied.
     Where there's no worker that can draw, nothing is baked and the live
     filter stays, as it always did. */
  const BAKER = `const blurAlpha = ${blurAlpha};
onmessage = async ({ data: j }) => {
  try {
    const cv = new OffscreenCanvas(j.W, j.H), cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(j.bmp, 0, 0, j.W, j.H);
    j.bmp.close && j.bmp.close();
    const px = cx.getImageData(0, 0, j.W, j.H), d = px.data, a = new Float32Array(j.W * j.H);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
    blurAlpha(a, j.W, j.H, j.sigma);
    for (let i = 0; i < a.length; i++) {
      d[i * 4] = j.r; d[i * 4 + 1] = j.g; d[i * 4 + 2] = j.b;
      d[i * 4 + 3] = Math.round(255 * j.op * Math.min(1, j.slope * a[i]));
    }
    cx.putImageData(px, 0, 0);
    postMessage({ id: j.id, blob: await cv.convertToBlob({ type: 'image/png' }) });
  } catch (e) { postMessage({ id: j.id }); }
};`;
  let baker, bakeSeq = 0;
  const bakeOff = (job) => new Promise((done) => {
    if (baker === undefined) {
      try {
        if (typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap !== 'function' || typeof Worker === 'undefined') throw 0;
        const w = new Worker(URL.createObjectURL(new Blob([BAKER], { type: 'text/javascript' })));
        w.waits = new Map();
        w.onmessage = ({ data }) => { const back = w.waits.get(data.id); w.waits.delete(data.id); back?.(data.blob || null); };
        w.onerror = () => { baker = null; w.waits.forEach((back) => back(null)); w.waits.clear(); };
        baker = w;
      } catch { baker = null; }
    }
    if (!baker) { job.bmp.close?.(); done(null); return; }
    const id = ++bakeSeq;
    baker.waits.set(id, done);
    baker.postMessage({ ...job, id }, [job.bmp]);
  });
  // any colour notation, as the canvas reads it back: #rrggbb or rgba()
  let tinter;
  const floodRGB = (c) => {
    tinter ||= document.createElement('canvas').getContext('2d');
    tinter.fillStyle = '#000'; tinter.fillStyle = c || '#000';
    const norm = String(tinter.fillStyle);
    return norm[0] === '#' ? [1, 3, 5].map((i) => parseInt(norm.slice(i, i + 2), 16)) : norm.match(/[\d.]+/g).slice(0, 3).map(Number);
  };
  const bakePicture = async (node, filterId) => {
    // its look is read from the page, so it must still be on it, and in view
    if (!await atRest(node)) return LATER;
    const fl = document.getElementById(filterId);
    if (!fl) return;
    const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((k) => parseFloat(fl.getAttribute(k)));
    const std = parseFloat(fl.querySelector('feGaussianBlur')?.getAttribute('stdDeviation') || '0');
    const slope = parseFloat(fl.querySelector('feFuncA')?.getAttribute('slope') || '1');
    const flood = fl.querySelector('feFlood');
    if (!(w > 0 && h > 0 && std > 0) || !flood) return;
    // the part as it's drawn, in its own coordinates, its look written inline
    const copy = node.cloneNode(true);
    copy.removeAttribute('transform'); copy.removeAttribute('class');
    const from = [node, ...node.querySelectorAll('*')], to = [copy, ...copy.querySelectorAll('*')];
    // what isn't drawn (a light that's off, say) adds nothing to the outline,
    // and its picture would only be one more to unpack
    const unseen = [];
    from.forEach((el, i) => {
      const cs = getComputedStyle(el), dst = to[i];
      if (el !== node && (cs.display === 'none' || cs.opacity === '0')) { unseen.push(dst); return; }
      dst.removeAttribute('class');
      let css = PAINT.map((p) => {
        let v = cs.getPropertyValue(p);
        // paint servers live in the page's defs: a silhouette only needs the cover
        if (/url\(/.test(v)) v = '#000';
        return v ? `${p}:${v}` : '';
      }).filter(Boolean).join(';');
      // the part's own place and opacity still apply to the picture inside it
      if (el === node) css += ';transform:none;filter:none;opacity:1';
      dst.setAttribute('style', css);
    });
    unseen.forEach((el) => el.remove());
    await Promise.all([...copy.querySelectorAll('image')].map(async (im) => {
      const href = im.getAttribute('href') || im.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (href && !href.startsWith('data:')) im.setAttribute('href', await dataURL(href));
    }));
    if (!await atRest(node)) return LATER;
    const k = Math.min(2, 900 / Math.max(w, h)), W = Math.ceil(w * k), H = Math.ceil(h * k);
    const doc = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="${x} ${y} ${w} ${h}">${new XMLSerializer().serializeToString(copy)}</svg>`;
    const pic = new Image();
    pic.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(doc);
    await pic.decode();
    if (!await atRest(node)) return LATER;
    // the silhouette goes to the worker as a bitmap (where a browser can't
    // make one straight from a picture of an svg, through a canvas)
    let bmp;
    try { bmp = await createImageBitmap(pic); } catch {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      cv.getContext('2d').drawImage(pic, 0, 0, W, H);
      bmp = await createImageBitmap(cv);
    }
    const [r, g, b] = floodRGB(flood.getAttribute('flood-color'));
    const op = parseFloat(flood.getAttribute('flood-opacity') || '1');
    const blob = await bakeOff({ bmp, W, H, sigma: std * k, r, g, b, op, slope });
    if (!blob) return;
    if (!await atRest(node)) return LATER;
    const im = document.createElementNS(NS, 'image');
    im.setAttribute('class', 'tw-baked tw-nohit');
    im.setAttribute('href', URL.createObjectURL(blob));
    for (const [k2, v] of [['x', x], ['y', y], ['width', w], ['height', h]]) im.setAttribute(k2, v);
    im.setAttribute('preserveAspectRatio', 'none');
    im.setAttribute('aria-hidden', 'true');
    await im.decode?.().catch(() => {});
    return im;
  };
  // Bakes wait their turn: one at a time, while the scene is at rest, and
  // only for a part that's on screen; a lit part goes first.
  const bakeJobs = [];
  let baking = false, bakeT = 0;
  const pumpBakes = () => {
    bakeT = 0;
    if (baking || !bakeJobs.length) return;
    const ready = bakeJobs.filter((j) => j.node.isConnected && !j.node.closest('.tw-culled'));
    if (zooming() || scene.classList.contains('tw-moving') || intro) { bakeT = setTimeout(pumpBakes, 500); return; }
    // nothing waiting is on screen: the next time the camera settles asks again (restage)
    if (!ready.length) return;
    const job = ready.find((j) => j.node.matches('.tw-live-glow, .tw-halo')) || ready[0];
    bakeJobs.splice(bakeJobs.indexOf(job), 1);
    baking = true;
    job.run().catch(() => {}).then(() => { baking = false; clearTimeout(bakeT); bakeT = setTimeout(pumpBakes, 120); });
  };
  const queueBake = (node, run) => { bakeJobs.push({ node, run }); if (!baking && !bakeT) bakeT = setTimeout(pumpBakes, 0); };
  // A part that swings about a point of its own box (the Civic's hood, the
  // lid) keeps its live glow: a picture inside it would make the box bigger,
  // and the part would swing about the wrong point.
  const pivotsOnBox = (n) => {
    for (let e = n; e && e !== scene; e = e.parentElement) {
      const box = getComputedStyle(e).transformBox;
      if (box === 'fill-box' || box === 'stroke-box') return true;
    }
    return false;
  };
  const bakePart = (n, id) => {
    if (n._baked || n._baking || n.matches(BAKE_SKIP) || typeof XMLSerializer === 'undefined') return;
    if (n._pivots ??= pivotsOnBox(n)) return;
    n._baking = true;
    const run = async () => {
      fitted(n, `twGlow-${id}`);
      const filterId = (n._fit?.[1] || '').match(/#([^)"']+)/)?.[1];
      const im = filterId && await bakePicture(n, filterId);
      // out of view part way through: back in the queue, for when it's seen again
      if (im === LATER) { if (n.isConnected) queueBake(n, run); else n._baking = false; return; }
      if (!im) { n._baking = false; return; }
      n.prepend(im);
      n._baked = im;
      // lit while it was baking: hand over from the live filter
      if (n.classList.contains('tw-live-glow')) n.style.filter = '';
    };
    queueBake(n, run);
  };
  const liveGlow = (n, id) => {
    n.classList.add('tw-live-glow');
    if (n._baked) return;
    n.style.filter = fitted(n, `twGlow-${id}`);
    bakePart(n, id);
  };
  // after the opening, the moving parts are baked ahead of their first hover
  const bakeAhead = () => Object.entries(LIVE).forEach(([id, sel]) => {
    const h = hotOf(id);
    if (h) $$(sel, h).forEach((n) => bakePart(n, id));
  });
  // Shiva's bars rise and fall under the place's still halo, and Safari
  // re-blurred the whole halo on every frame of it (about 33 fps with Shiva
  // open). Its halo is baked once into a picture the same way.
  const BAKE_HALO = new Set(['shiva']);
  const bakeHalo = (id, g) => {
    if (g._baking) return;
    g._baking = true;
    const filterId = (g.getAttribute('filter') || '').match(/#([^)"']+)/)?.[1];
    const run = () => {
      if (halos[id] !== g) return;
      if (!g.isConnected) { g._baking = false; return; }
      queueBake(g, () => (halos[id] === g && g.isConnected ? bakePicture(g, filterId) : Promise.resolve(null)).then((im) => {
        if (!im || im === LATER || halos[id] !== g || !g.isConnected) { if (halos[id] === g) g._baking = false; return; }
        im.setAttribute('class', 'tw-nohit');
        const still = document.createElementNS(NS, 'g');
        still.setAttribute('class', g.getAttribute('class'));
        still.setAttribute('aria-hidden', 'true');
        if (g.hasAttribute('transform')) still.setAttribute('transform', g.getAttribute('transform'));
        still.append(im);
        still._lite = g._lite;
        halos[id] = still;
        if (g.isConnected) g.replaceWith(still);
      }));
    };
    if (filterId) setTimeout(run, 300);
  };
  let lit = null;
  const glow = (id) => {
    if (lit === id) return;
    if (lit) {
      if (halos[lit]) { halos[lit].remove(); halos[lit]._lite.remove(); }
      const h = hotOf(lit); if (h) $$(LIVE[lit] || '.tw-none', h).forEach((n) => { n.style.filter = ''; n.classList.remove('tw-live-glow'); });
      if (lit === 'adt') stickers.forEach((n) => { n.style.filter = ''; });
    }
    lit = id;
    if (id === 'adt') {
      // Read all sticker bounds before invalidating the next one's layout.
      const onstage = stickers.filter(n => !n.closest('.tw-culled'));
      const filters = onstage.map(n => fitted(n, 'twGlow-adt'));
      onstage.forEach((n, i) => { n.style.filter = filters[i]; });
    }
    const h = id && hotOf(id);
    if (!h) return;
    let g = halos[id];
    if (!g) {
      // Only the outer wall casts the dealership glow. Avoid copying and
      // filtering every car, glass mask and interior at the zoom resolution.
      if (id === 'toyota') {
        g = document.createElementNS(NS, 'g');
        const edge = document.createElementNS(NS, 'path');
        edge.setAttribute('transform', $('.tw-facade', h).parentNode.getAttribute('transform'));
        edge.setAttribute('d', 'M398 482L438 461H462V334H458V324H560V218Q732 198.6 904 218V284H1134V482Z');
        g.append(edge);
      } else {
        g = h.cloneNode(true);
      }
      g.removeAttribute('data-id'); g.removeAttribute('style');
      g.setAttribute('class', 'tw-halo'); g.setAttribute('aria-hidden', 'true');
      if (id === 'adt') {
        // The camera already has its own glow. Limit this filter to the
        // sign instead of a surface reaching all the way up to the roof.
        $('.tw-cctv', g)?.remove();
        $('.tw-adtsign', g).setAttribute('filter', fitted($('.tw-adtsign', h), 'twHalo-adt'));
      } else if (id !== 'toyota') {
        g.setAttribute('filter', fitted(h, `twHalo-${id}`));
      }
      $$('.tw-hit, .tw-dmg, .tw-pane-damage, .tw-fallshard' + (SKIP[id] ? ', ' + SKIP[id] : ''), g).forEach((n) => n.remove());
      $$('.tw-bump.off', g).forEach((n) => n.classList.remove('off'));
      $$('.tw-snowimg, .tw-textsnow, .tw-snowy', g).forEach((n) => n.remove());
      // and a light copy for while the scene leans in: the place's shapes in
      // its colour, outlined thick, no blur (the blur redrawn every frame of
      // a zoom is what made it crawl), so the glow never goes out
      const lite = g.cloneNode(true);
      lite.removeAttribute('filter');
      lite.setAttribute('class', 'tw-halo tw-halo-lite');
      lite.style.setProperty('--tint', getComputedStyle(h).getPropertyValue('--tint'));
      $$('image, text, .tw-nohit, .tw-night, .tw-vc-halo', lite).forEach((n) => n.remove());
      if (id === 'toyota') {
        // Feather the silhouette with translucent strokes. Unlike a large
        // Gaussian filter this needs no separate full-size raster surface.
        const edge = g.firstElementChild;
        g.setAttribute('stroke', getComputedStyle(h).getPropertyValue('--tint').trim());
        g.setAttribute('fill', 'none');
        g.setAttribute('stroke-linejoin', 'round');
        g.replaceChildren();
        for (let i = 1; i <= 12; i++) {
          const band = edge.cloneNode();
          band.setAttribute('stroke-width', 3.6 * i);
          band.setAttribute('stroke-opacity', .115 * Math.exp(-.02 * i * i));
          g.append(band);
        }
      }
      g._lite = lite;
      halos[id] = g;
    }
    h.parentNode.insertBefore(g._lite, h);
    h.parentNode.insertBefore(g, h);
    if (BAKE_HALO.has(id)) bakeHalo(id, g);
    // the open place keeps its glow while the scene leans in
    g.classList.toggle('keep', id === cur); g._lite.classList.toggle('keep', id === cur);
    $$(LIVE[id] || '.tw-none', h).forEach((n) => liveGlow(n, id));
  };
  // Generous, invisible hit areas, so a small move doesn't drop the hover
  // in the gaps between a thing's parts.
  // The art itself remains clickable. Add the forgiving space between
  // parts only for visible buildings, after the camera has settled.
  const pendingHits = new Set(hots);
  const makeHitArea = (h) => {
    const parts = h.firstElementChild && h.firstElementChild.tagName === 'g' ? [...h.firstElementChild.children] : [...h.children];
    const hit = document.createElementNS(NS, 'path');
    let outline = '';
    hit.setAttribute('class', 'tw-hit');
    const back = h.getCTM().inverse();
    parts.forEach((p) => {
      // only what is drawn counts: Chrome measures hidden pieces too (ADT's
      // alarm glow, a big circle, made the dealership wall part of ADT)
      if (p.matches('.tw-nohit, .tw-snowimg, .tw-snowy, .tw-textsnow')) return;
      let b; try { b = p.getBBox(); } catch (e) { return; }
      if (!b || b.width * b.height === 0) return;
      const m = back.multiply(p.getCTM());
      // Transform the centre and the two half-extents of each rectangle.
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      const dx = (Math.abs(m.a * b.width) + Math.abs(m.c * b.height)) / 2 + 1;
      const dy = (Math.abs(m.b * b.width) + Math.abs(m.d * b.height)) / 2 + 1;
      outline += `M${m.a*x + m.c*y + m.e - dx} ${m.b*x + m.d*y + m.f - dy}h${2*dx}v${2*dy}h${-2*dx}Z`;
    });
    hit.setAttribute('d', outline);
    return hit;
  };
  const prepareHits = () => {
    const ready = [...pendingHits].filter(h => !h.closest('.tw-culled'));
    if (!ready.length) return;
    const skip = ready.flatMap(h => $$('.tw-nohit', h));
    skip.forEach(n => { n.style.display = 'none'; });
    const paths = ready.map(makeHitArea);
    ready.forEach((h, i) => { h.prepend(paths[i]); pendingHits.delete(h); });
    skip.forEach(n => { n.style.display = ''; });
  };

  /* ---------------------------------------------------------- the lean in */
  let arrived = false;
  const arrive = () => { arrived = true; tw.classList.add('arrive'); };
  const panL = $('.tw-pan-l', tw), panR = $('.tw-pan-r', tw);
  // The sun and the moon are in the sky, with the stars: set once, where
  // they look right from the visitor center; after that they move as the
  // sky does (a little as the street slides, out of view as it leans in).
  const moonG = $('.tw-moon', scene), sunG = $('.tw-sun', scene);
  const placeOrbs = () => {
    const x = homeX() * 0.4 + vw * 0.8, y = BOTTOM - vh + Math.max(64, vh * 0.16);
    moonG.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    sunG.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + 6).toFixed(1)})`);
  };
  placeOrbs();
  // The colour of the sky at the top of the window (night or day, greyer in
  // rain or snow), for the browser's own bar and the page behind the street.
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const skyAt = (y, night) => {
    const st = night ? D.sky.night : D.sky.day, t = clamp((y + 700) / 1300, 0, 1);
    let i = 1; while (i < st.length - 1 && st[i][0] < t) i++;
    const [o0, c0] = st[i - 1], [o1, c1] = st[i];
    return mix(hex(c0), hex(c1), clamp((t - o0) / (o1 - o0 || 1), 0, 1));
  };
  let barOn = false, barSet = '', barMeta = null, farY = 0, wxGrey = 0;
  const isNight = () => /midnight|terminal/.test(document.documentElement.dataset.theme || '');
  const barColour = () => {
    const n = isNight();
    let c = skyAt(vb[1] - farY + 2, n);
    if (wxGrey) c = mix(c, hex(n ? '#0b0f1d' : '#77828f'), wxGrey);
    return '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  };
  const paintBar = () => {
    if (!barOn) return;
    const c = barColour();
    if (c === barSet) return;
    barSet = c;
    if (!barMeta) barMeta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (barMeta) barMeta.content = c;
    stage.style.backgroundColor = c;
  };
  // script.js asks for it when the theme changes
  window.__twBar = () => { if (!barOn) return null; barSet = ''; requestAnimationFrame(paintBar); return barColour(); };
  let explored = false, actorFrame = 0, lastT = 0, visible = true;
  let showRover = false, showRobot = false, showLift = false, showCctv = false, showDish = false;
  const actorsRunning = () => visible && !reduced &&
    !scene.matches('.tw-moving, .tw-zooming') &&
    (showRover || showRobot || showLift || showCctv || showDish);
  const syncActors = () => {
    const inView = (left, right) => left < vb[0] + vb[2] + 90 && right > vb[0] - 90;
    showRover = inView(bots.rfa.box[0], bots.rfa.box[1]);
    showRobot = inView(bots.rjax.box[0], TARGET[0]);
    const [bayX, , bayWidth] = D.roles.hunter.zoom;
    const liftInView = inView(bayX, bayX + bayWidth);
    if (showLift !== liftInView) scene.classList.toggle('tw-bay-visible', liftInView);
    showLift = liftInView;
    showCctv = inView(1180, 1360);
    showDish = inView(3020, 3140);
    if (!actorFrame && actorsRunning()) {
      lastT = 0;
      actorFrame = requestAnimationFrame(tickActors);
    }
  };
  /* Only what's in view keeps moving. An animation off the edge of the
     screen still costs the page a style, layout and paint pass every frame,
     so once the camera settles, those well out of sight wait where they are
     (paused, not reset) until the camera brings them back. */
  let stageT = 0, offstage = new Set();
  const restage = () => {
    stageT = 0;
    if (!stage.clientWidth) return; // Resizing back to the street queues a fresh pass.
    if (scene.matches('.tw-moving, .tw-zooming')) return; // Camera completion queues a fresh pass.
    const w = innerWidth, h = innerHeight, mx = w * .25, my = h * .25;
    const away = new Set();
    const onstage = $$('.tw-slice:not(.tw-culled)', scene);
    for (const a of onstage.flatMap(box => box.getAnimations({ subtree: true }))) {
      const t = a.effect?.target;
      if (!t || typeof CSSAnimation === 'undefined' || !(a instanceof CSSAnimation) || away.has(t)) continue;
      const r = t.getBoundingClientRect();
      if ((r.width || r.height) > 0 && (r.right < -mx || r.left > w + mx ||
          (r.bottom < -my || r.top > h + my))) away.add(t);
    }
    for (const t of offstage) if (!away.has(t)) t.classList.remove('tw-offstage');
    for (const t of away) if (!offstage.has(t)) t.classList.add('tw-offstage');
    offstage = away;
    prepareHits();
    if (bakeJobs.length && !baking && !bakeT) bakeT = setTimeout(pumpBakes, 0);
  };
  const queueRestage = () => { clearTimeout(stageT); stageT = setTimeout(restage, 120); };
  // Each slice is a real, bounded paint surface. The sky and the street
  // move on two HTML compositor layers; SVG geometry stays at rest between
  // changes of resolution or trips beyond the prepainted margin.
  const makePlane = selector => {
    const element = $(selector, scene);
    return { element, baseDensity: 0, slices: [...element.children].map(box => ({
      box, outside: box.classList.contains('tw-culled'), art: box.firstElementChild, bounds: box.dataset.bounds?.split(' ').map(Number)
    })) };
  };
  const skyPlane = makePlane('.tw-sky-plane'), streetPlane = makePlane('.tw-street-plane');
  let barT = 0;
  const skyY = y => y - (y - (BOTTOM - vh)) * .12;
  const planeTransform = (plane, x, y, density) =>
    `translate3d(${-x * density}px, ${-y * density}px, 0) scale(${density / plane.baseDensity})`;
  // A 2x display needs four times as many pixels for every spare tile.
  // Limit the street margin there without changing visible detail.
  const streetPad = chromium && devicePixelRatio >= 2 ? .32 : .58;
  const sliceTransform = (base, density) => {
    const resize = base === density ? '' : `scale(${base / density})`;
    return (resize + ' translateZ(0)').trim();
  };
  const movePlane = (plane, x, y, w, h, density, moving, sweep) => {
    // Finish at the actual display scale. Leaving opposing scale transforms
    // on the layers can make the compositor reuse a low-resolution raster.
    const nextBase = sweep?.targetDensity ?? (moving ? plane.baseDensity || density : density);
    if (plane.baseDensity !== nextBase) plane.baseDensity = nextBase;
    const base = plane.baseDensity;
    const closeup = density > scale * 1.05;
    plane.element.style.transform = planeTransform(plane, x, y, density);
    if (sweep && plane.sweep === sweep) return;
    plane.sweep = sweep;
    const rest = !moving && !sweep;
    plane.later = rest ? [] : null;
    if (rest) plane.at = [x, y, w, h, density];
    const [visibleLeft, visibleTop, visibleRight, visibleBottom] = sweep?.bounds ?? [x, y, x + w, y + h];
    // Keep a landmark's backing store anchored to the street. A horizontal
    // pan can reuse it all the way across the screen, including reversals.
    for (const slice of plane.slices) {
      const { box, art, bounds } = slice;
      const left = bounds ? Math.max(visibleLeft, bounds[0]) : visibleLeft;
      const top = bounds ? Math.max(visibleTop, bounds[1]) : visibleTop;
      const right = bounds ? Math.min(visibleRight, bounds[2]) : visibleRight;
      const bottom = bounds ? Math.min(visibleBottom, bounds[3]) : visibleBottom;
      // A slice outside the zoom path still has its old coordinates.
      // Hide it before the parent layer switches to the new scale.
      const outside = sweep || (closeup && !moving) ?
        right <= left || bottom <= top :
        right < left - w * .24 || bottom < top - h * .22;
      // A slice just off screen is kept ready for a pan, but at rest it's
      // readied after the camera has stopped, one at a time (see
      // readyLater), not in the frame it lands: switching one on lays out
      // and paints everything on it. Until then it stays hidden.
      if (rest && !outside && slice !== plane.now && (right <= left || bottom <= top)) {
        const c = slice.cache;
        if (slice.outside || !c || left < c.left || top < c.top || right > c.right || bottom > c.bottom || density !== c.density) {
          if (!slice.outside) { slice.outside = true; box.classList.add('tw-culled'); }
          plane.later.push(slice);
          continue;
        }
      }
      if (outside !== slice.outside) {
        slice.outside = outside;
        box.classList.toggle('tw-culled', outside);
      }
      if (outside) continue;

      // Prepaint the zoom path at its highest magnification where the slice
      // fits. Cap the backing store for long sweeps and large displays.
      const detail = sweep?.focus === box;
      const rasterLimit = detail && Math.min(
        Math.sqrt(5.5 * viewportWidth * vh * scale / ((right - left) * (bottom - top))),
        8192 / ((devicePixelRatio || 1) * Math.max(right - left, bottom - top))
      );
      const sweepDensity = sweep && viewportWidth / (visibleRight - visibleLeft);
      const paintDensity = sweep?.fixedDensity ? sweep.endDensity :
        detail ? Math.min(sweep.targetDensity, rasterLimit) : sweep ? Math.min(Math.max(sweepDensity, sweep.floorDensity || 0), sweep.startDensity) : density;
      const cache = slice.cache;
      // On the return trip, reuse a detailed layer that's already painted
      // across this path. It will shrink on screen as the camera pulls back.
      const reuseDetail = sweep && density > sweep.endDensity && cache?.detail;
      if (cache && left >= cache.left && top >= cache.top &&
          right <= cache.right && bottom <= cache.bottom &&
          (sweep ? (detail || sweep.fixedDensity ? cache.density === paintDensity : reuseDetail || cache.density <= paintDensity * 1.45) :
            moving ? density < cache.density * 2.4 : density === cache.density)) {
        if (cache.base !== base) {
          cache.base = base;
          box.style.left = cache.left * base + 'px';
          box.style.top = cache.top * base + 'px';
          box.style.transform = sliceTransform(base, cache.density);
        }
        continue;
      }
      // Zoom bounds already cover every intermediate frame. Extra margins
      // are only needed for open-ended panning.
      const padX = sweep ? 0 : w * (closeup ? .08 : streetPad);
      // At street level the camera only pans horizontally.
      const padY = sweep ? 0 : closeup ? h * .08 : 1;
      const x0 = bounds ? Math.max(bounds[0], left - padX) : left - padX;
      const y0 = bounds ? Math.max(bounds[1], top - padY) : top - padY;
      const x1 = bounds ? Math.min(bounds[2], right + padX) : right + padX;
      const y1 = bounds ? Math.min(bounds[3], bottom + padY) : bottom + padY;
      // Close up and on the move, a slice can sit just past its narrow margin:
      // there's nothing of it to draw (and a viewBox can't be negative).
      if (x1 <= x0 || y1 <= y0) {
        if (!slice.outside) { slice.outside = true; box.classList.add('tw-culled'); }
        continue;
      }
      slice.cache = { left: x0, top: y0, right: x1, bottom: y1, density: paintDensity, base, detail };
      box.style.left = x0 * base + 'px';
      box.style.top = y0 * base + 'px';
      box.style.width = (x1 - x0) * paintDensity + 'px';
      box.style.height = (y1 - y0) * paintDensity + 'px';
      box.style.transform = sliceTransform(base, paintDensity);
      art.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
    }
    if (plane.later?.length) readyLater();
  };
  let laterT = 0;
  const readyLater = () => {
    if (laterT) return;
    const step = () => {
      laterT = 0;
      for (const plane of [streetPlane, skyPlane]) {
        const slice = plane.later?.shift();
        if (!slice) continue;
        plane.now = slice;
        movePlane(plane, ...plane.at, false);
        plane.now = null;
        laterT = setTimeout(step, 50);
        return;
      }
      // all ready: what's on them may move again where it's in view
      queueRestage();
    };
    laterT = setTimeout(step, 140);
  };
  const placeVB = (b, moving, sweeps) => {
    focusedPointerMatrix = null;
    vb = b;
    const [x, y, w, h] = b, density = viewportWidth / w;
    movePlane(streetPlane, x, y, w, h, density, moving, sweeps?.[0]);
    movePlane(skyPlane, x * .4, skyY(y), w, h, density, moving, sweeps?.[1]);
    farY = y - skyY(y);
    // the browser bar's colour follows the sky, a few times a second while moving
    const now = performance.now();
    if (!moving || now - barT > 140) { barT = now; paintBar(); }
    if (!moving) queueRestage();
    syncActors();
    // the truck backs in once its waiting spot is well in view
    if (!arrived && camX < D.truck.right - vw * 0.15) arrive();
    // the edge arrows wait until the street has been moved at least once
    panL.classList.toggle('on', explored && !cur && camX > 4);
    panR.classList.toggle('on', explored && !cur && camX < WORLD - vw - 4);
  };
  const setVB = (b) => placeVB(b, false);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const SWEEP_SPAN = 3.2;
  // Chrome's view-transition snapshots can drop individual SVG tiles on
  // the return frame. Keep two live planes at street density instead. During
  // zoom only their transforms change, never the resolution of the artwork.
  if (chromium) {
    scene.classList.add('tw-live-camera');
    for (const plane of [skyPlane, streetPlane]) plane.element.style.willChange = 'transform';
  }
  let zoomUntil = 0;
  const zooming = () => scene.classList.contains('tw-zooming') || performance.now() < zoomUntil;
  let cameraMotion = [];
  const stopCamera = () => {
    cancelAnimationFrame(anim);
    for (const motion of cameraMotion) motion.cancel();
    cameraMotion = [];
  };
  const tween = (to, ms = 850, fn = ease, done, { streetReturn = false, showroomReturn = false, preparedPan, onStart } = {}) => {
    stopCamera();
    zoomUntil = reduced ? 0 : performance.now() + ms + 40;
    if (reduced) { setVB(to); onStart?.(); done?.(); return; }
    // While the scene moves the glow steps aside (redrawing it at every
    // step of the zoom is the expensive part) and comes back when it lands.
    const from = vb.slice();
    scene.classList.add('tw-moving', 'tw-zooming'); scene.classList.toggle('tw-glide', ms >= 2000);
    const targetDensity = viewportWidth / to[2];
    const startDensity = viewportWidth / from[2];
    // On partial views the camera must remain live. Chrome can lose
    // tiles if the whole street is enlarged to the target resolution.
    const focus = !chromium && targetDensity > startDensity ?
      $('.tw-hot.tw-cur, [data-memory].memory-open', scene)?.closest('.tw-slice') : null;
    const sweep = (sky) => {
      const x = b => b[0] * (sky ? .4 : 1);
      const y = b => sky ? skyY(b[1]) : b[1];
      const left = Math.min(x(from), x(to)), right = Math.max(x(from) + from[2], x(to) + to[2]);
      const top = Math.min(y(from), y(to)), bottom = Math.max(y(from) + from[3], y(to) + to[3]);
      // A trip up to about three screens wide is prepared too, so the
      // compositor carries the camera instead of the page repainting the
      // street every frame. Wider trips keep the normal moving window.
      const span = Math.max((right - left) / Math.max(from[2], to[2]), (bottom - top) / Math.max(from[3], to[3]));
      if (span > SWEEP_SPAN) return;
      // Give the return view a small guard band for fractional tile edges.
      const padX = chromium ? vw * .12 : streetReturn ? to[2] * .08 : 0;
      const padY = chromium ? 2 : streetReturn ? to[3] * .08 : 0;
      return {
        bounds: [left - padX, top - padY, right + padX, bottom + padY],
        fixedDensity: chromium || streetReturn,
        targetDensity: chromium ? scale : streetReturn || (focus && !sky) ? targetDensity : undefined,
        startDensity,
        // Never paint the street softer than a trip at the old 1.55 limit
        // did, however wide the trip; memory stays bounded by SWEEP_SPAN.
        floorDensity: startDensity / 1.55,
        endDensity: chromium ? scale : targetDensity,
        focus: sky ? null : focus
      };
    };
    const sweeps = preparedPan ?? (ms < 2000 ? [sweep(false), sweep(true)] : undefined);
    const fixed = chromium && !preparedPan && sweeps?.every(Boolean);
    const compositorReturn = !chromium && streetReturn && showroomReturn && sweeps?.every(Boolean) && !!scene.animate;
    const interpolate = u => {
      const k = fn(clamp(u, 0, 1));
      return from.map((v, i) => v + (to[i] - v) * k);
    };
    let t0, previous;
    const f = (t) => {
      if (t0 === undefined) { t0 = previous = t; onStart?.(); }
      // Don't jump across the entire building after a slow card layout.
      if (fixed) t0 += Math.max(0, t - previous - 50);
      previous = t;
      const u = (t - t0) / ms;
      if (u < 1) {
        const current = interpolate(u);
        if (cameraMotion.length) {
          // Keep input and weather coordinates in sync while the browser
          // animates the prepared layers independently of the main thread.
          vb = current;
          farY = vb[1] - skyY(vb[1]);
        } else {
          placeVB(current, true, sweeps);
        }
        anim = requestAnimationFrame(f);
      } else {
        // Install the final transforms beneath the animations before releasing them.
        if (fixed || (compositorReturn && cameraMotion.length)) placeVB(to, true, sweeps);
        stopCamera();
        if (streetReturn) zoomUntil = 0;
        scene.classList.remove('tw-moving', 'tw-zooming', 'tw-glide');
        if (fixed) {
          // Replacing the SVG viewBoxes on this frame discards the tiles
          // that are still on screen. The next pan naturally recrops them.
          syncActors();
          // The same street tiles remain in use in the close-up. Reclassifying
          // their effects as offscreen here would rebuild them on the way back.
          if (streetReturn) queueRestage();
        } else setVB(to);
        done?.();
      }
    };
    const start = t => {
      // Keep the prepared return tiles on the same transform path as a pan,
      // so WebKit doesn't swap a separately animated backing store at the end.
      if (!fixed && (compositorReturn || (!streetReturn && sweeps?.every(Boolean) && scene.animate))) {
        const steps = Math.ceil(ms / (preparedPan ? 50 : 16));
        const frames = Array.from({ length: steps + 1 }, (_, i) => interpolate(i / steps));
        cameraMotion = [streetPlane, skyPlane].map((plane, i) => {
          const keyframes = frames.map(([x, y, w]) => ({
            transform: planeTransform(plane, i ? x * .4 : x, i ? skyY(y) : y, viewportWidth / w)
          }));
          const motion = plane.element.animate(keyframes, { duration: ms, fill: 'both' });
          motion.startTime = t;
          return motion;
        });
      }
      f(t);
    };
    if (from[2] !== to[2] && sweeps?.some(Boolean)) {
      // Prepare both showroom return layers together so there is a full paint
      // before they move. Other transitions can spread setup over two frames.
      placeVB(from, true, compositorReturn ? sweeps : [sweeps[0], undefined]);
      zoomUntil += 80;
      anim = requestAnimationFrame(() => {
        placeVB(from, true, sweeps);
        anim = requestAnimationFrame(start);
      });
    } else {
      // The intro already has both planes painted. Run the descent on
      // the compositor too, independent of loader cleanup and image decode.
      anim = requestAnimationFrame(preparedPan ? start : f);
    }
  };
  const frame = (z, left) => {
    const [x, y, w, h] = z, cx = x + w / 2, cy = y + h / 2;
    const free = clamp(1 - (panel.offsetWidth + 28) / (stage.clientWidth || innerWidth), 0.3, 1), A = vh / vw;
    let fw = w / (free * 0.88), fh = fw * A;
    if (fh < h * 1.25) { fh = h * 1.25; fw = fh / A; }
    fw = Math.min(fw, Math.max(vw, w / (free * 0.96))); fh = fw * A;
    const fx = left ? cx - fw * (1 - free / 2) : cx - fw * (free / 2);
    return [fx, clamp(cy - fh / 2, BOTTOM - vh, BOTTOM - fh), fw, fh];
  };
  // Sliding along the street: the wheel (either direction), dragging, the
  // arrow keys and the two edge buttons.
  let glide = 0;
  const panTo = (x, ms = 600) => {
    cancelAnimationFrame(glide); if (typeof glideStop === 'function') glideStop();
    const to = clamp(x, 0, Math.max(0, WORLD - vw));
    if (reduced || ms === 0) { camX = to; setVB(view()); return; }
    const from = camX, t0 = performance.now();
    const f = (t) => {
      const k = ease(clamp((t - t0) / ms, 0, 1));
      camX = from + (to - from) * k;
      slid(); placeVB(view(), k < 1);
      if (k < 1) glide = requestAnimationFrame(f);
    };
    glide = requestAnimationFrame(f);
  };
  /* Gliding: the wheel, a trackpad and the arrow keys only say where the
     street should be; once a frame it eases there, so the motion is smooth
     and the scene is laid out once per frame however fast the input comes.
     Holding an arrow key keeps it rolling at an even pace. */
  let gTo = null, gRaf = 0, gT = 0, keyDir = 0;
  const glideStep = (t) => {
    const dt = Math.min(0.05, Math.max(0.001, (t - gT) / 1000)); gT = t;
    const max = Math.max(0, WORLD - vw);
    if (keyDir) gTo = clamp(gTo + keyDir * 820 / scale * dt, 0, max);
    const d = gTo - camX;
    camX = Math.abs(d) < 0.2 && !keyDir ? gTo : camX + d * (1 - Math.exp(-dt * 15));
    const moving = camX !== gTo || !!keyDir;
    slid(); placeVB(view(), moving);
    if (moving) gRaf = requestAnimationFrame(glideStep); else { gRaf = 0; gTo = null; }
  };
  const glideBy = (dx) => {
    cancelAnimationFrame(glide);
    gTo = clamp((gTo === null ? camX : gTo) + dx, 0, Math.max(0, WORLD - vw));
    if (reduced) { camX = gTo; gTo = null; setVB(view()); return; }
    if (!gRaf) { gT = performance.now(); gRaf = requestAnimationFrame(glideStep); }
  };
  const glideStop = () => { cancelAnimationFrame(gRaf); gRaf = 0; gTo = null; keyDir = 0; };
  document.addEventListener('keyup', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') keyDir = 0; });
  addEventListener('blur', () => { keyDir = 0; });
  /* The opening: the street starts up in the sky, and the moment the mark
     sets off for the corner it comes down to the visitor center in one
     continuous glide: slowest up among the stars, easing in and out so it
     starts and lands without a jolt. Half a second after it lands, the lamps
     on the welcome sign come on (after dark). */
  let intro = false;
  // it starts high enough that only sky and stars show (the hills too are out of sight)
  const INTRO = 4100, RISE = 480;
  const smooth = (u) => u * u * u * (u * (u * 6 - 15) + 10);
  const glideDown = (u) => Math.pow(smooth(u), 1.75);
  const lampsOn = () => setTimeout(() => tw.classList.add('signlit'), 500);
  const flyAway = () => { const b = $('.tw-bfly', scene); if (!b || tw.classList.contains('bfly-away')) return; tw.classList.add('bfly-away'); setTimeout(() => b.remove(), 4200); };
  const loader = document.getElementById('pageLoader');
  const startBar = () => { if (barOn) return; barOn = true; paintBar(); };
  if (loader && document.documentElement.classList.contains('is-loading')) {
    // Start behind the language picker. The camera sees the opening
    // column first, followed by the rest of the street and its cards.
    loader.townArt = Promise.resolve().then(warmTown);
  }
  if (!reduced && loader && document.documentElement.classList.contains('is-loading')) {
    intro = true;
    const introLock = new AbortController();
    const blockScroll = (event) => { if (!event.ctrlKey && event.cancelable) event.preventDefault(); };
    for (const type of ['wheel', 'touchmove']) {
      window.addEventListener(type, blockScroll, { capture: true, passive: false, signal: introLock.signal });
    }
    const endIntro = () => {
      introLock.abort();
      intro = false;
      tw.classList.remove('intro');
      lampsOn();
      hint();
    };
    tw.classList.add('intro');
    const arrival = view();
    const departure = [camX, BOTTOM - vh - RISE, vw, vh];
    // Rasterize the visible downward route while the loading paper covers it.
    const panLayers = [false, true].map(sky => {
      const x = camX * (sky ? .4 : 1);
      const y = value => sky ? skyY(value) : value;
      return { bounds: [x, y(departure[1]), x + vw, y(arrival[1]) + vh], startDensity: viewportWidth / vw, endDensity: viewportWidth / vw };
    });
    placeVB(departure, true, panLayers);
    // Do this before the wink. A camera class change at take-off would
    // restart the street's SVG animations during the shortest loader beat.
    scene.classList.add('tw-moving', 'tw-zooming', 'tw-glide');
    prepareHits();
    let begun = false;
    const begin = () => {
      if (begun) return; begun = true;
      if (!intro || cur) { scene.classList.remove('tw-moving', 'tw-zooming', 'tw-glide'); endIntro(); setTimeout(flyAway, 1200); return; }
      const target = view();
      const prepared = target.every((value, i) => value === arrival[i]) && vb.every((value, i) => value === departure[i]);
      tween(target, INTRO, glideDown, undefined, { preparedPan: prepared ? panLayers : undefined });
      setTimeout(() => { endIntro(); flyAway(); setTimeout(bakeAhead, 1500); }, INTRO + 80);
    };
    // the street starts down as the mark takes off; the browser's bar turns
    // sky coloured once the loading screen has cleared
    const mo = new MutationObserver(() => {
      const gone = !document.documentElement.classList.contains('is-loading');
      if (loader.classList.contains('is-flying') || loader.classList.contains('is-revealing') || gone) begin();
      if (loader.classList.contains('is-revealing') || gone) { startBar(); mo.disconnect(); }
    });
    mo.observe(loader, { attributes: true, attributeFilter: ['class'] });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  } else { setVB(view()); startBar(); lampsOn(); if (returnX == null) setTimeout(hint, 700); setTimeout(flyAway, 1600); setTimeout(bakeAhead, 2500); }

  /* ---------------------------------------------------------- how to get around */
  // Once the street has settled, a small card in the middle shows how to
  // move along it, with the gesture drawn out; it goes once you do.
  function hint() {
    if (cur || !matchMedia('(min-width: 720px) and (hover: hover) and (pointer: fine)').matches || $('.tw-hint', stage)) return;
    const h = document.createElement('div');
    h.className = 'tw-hint';
    h.setAttribute('role', 'status');
    h.innerHTML = `<div class="tw-hint-g" aria-hidden="true"><div class="tw-hint-pad"><span class="tw-hint-dots"><i></i><i></i></span><span class="tw-hint-ar l"></span><span class="tw-hint-ar r"></span></div><span class="tw-hint-or">or</span><div class="tw-hint-mouse"><span class="tw-hint-wheel"></span><span class="tw-hint-cable"></span></div></div><p><b>Scroll to look around</b><span>Two-finger swipe on a trackpad,<br>or roll the mouse wheel.<br>You can also drag the street.</span></p>`;
    stage.appendChild(h);
    const bye = () => { if (!h.isConnected || h.classList.contains('out')) return; h.classList.add('out'); setTimeout(() => h.remove(), 500); ['wheel', 'pointerdown', 'keydown'].forEach((t) => removeEventListener(t, bye, true)); };
    ['wheel', 'pointerdown', 'keydown'].forEach((t) => addEventListener(t, bye, true));
    setTimeout(bye, 8000);
  }

  /* ---------------------------------------------------------- the card */
  // Story first, then its photos, then the numbers, the connections and the tools.
  const logo = (L) => L[0] === L[1] ? `<img src="assets/logos/opt/${L[0]}.webp" alt="" />` : `<img class="lg-d" src="assets/logos/opt/${L[0]}.webp" alt="" /><img class="lg-l" src="assets/logos/opt/${L[1]}.webp" alt="" />`;
  const linksOf = (id) => D.links.filter((l) => l[0] === id || l[1] === id);
  // The visitor center's card: a postcard from Sommiville, a stamp with my
  // face on it, a postmark with today's date, a note, a photo from when I was
  // little, and my name at the bottom.
  const postcard = (r) => {
    const d = new Date(), day = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
    return `<div class="tw-pc">
      <div class="tw-pc-letter">
        <div class="tw-pc-top"><span class="tw-pc-greet">Greetings from</span><span class="tw-pc-town">SOMMIVILLE</span></div>
        <div class="tw-pc-stampwrap"><span class="tw-pc-stamp"><img src="${r.photos[0]}" alt="Ajay Sommi" /></span><span class="tw-pc-mark" aria-hidden="true"><b>VISITOR CENTER</b><i>${esc(day)}</i></span></div>
        <div class="tw-pc-note">${r.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</div>
        <figure class="tw-pc-snap"><button type="button" aria-label="Open photo"><img src="${r.photos[1]}" alt="" loading="lazy" decoding="async" /></button><figcaption>20+ years of experience</figcaption></figure>
        ${r.quote ? `<blockquote class="tw-pc-quote">“${esc(r.quote)}”</blockquote>` : ''}
        <p class="tw-pc-sign">See you around town,<b>Ajay Sommi</b></p>
      </div>
      <div class="tw-pc-destinations">
        <a href="resume.html">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4v13H6zM14 3.5v4h4M9 12h6m-6 4h6"/></svg>
          <span>Resume</span>
        </a>
        <a href="classic.html">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 9h17M8 13h8m-8 3h5"/></svg>
          <span>Classic Portfolio</span>
        </a>
      </div>
    </div>`;
  };
  const openedLetters = new Set();
  const letterInks = ['#9c5145', '#50756b', '#776282', '#9d643f'];
  const letters = (r) => `
    <div class="tw-mail-tray">
      <h3 class="tw-mail-title">${esc(r.org)}</h3>
      <p class="tw-mail-intro">Pick an envelope to read a recommendation from someone I’ve worked with.</p>
      <ul class="tw-mail-stack">${r.letters.map(([name, org, , stamp], i) => `
        <li><button type="button" class="tw-envelope" aria-expanded="false" data-letter="${i}" style="--letter-ink:${letterInks[i % letterInks.length]}">
          <span class="tw-envelope-postage" aria-hidden="true"><span>${stamp ? `<img src="assets/logos/opt/${esc(stamp)}.webp" alt="">` : esc(name[0])}</span></span>
          <span class="tw-envelope-to" aria-hidden="true">To Ajay Sommi</span>
          <span class="tw-envelope-from">From <b>${esc(name)}</b></span>
          <span class="tw-envelope-org">${esc(org)}</span>
          ${openedLetters.has(i) ? '<small class="tw-envelope-read">Opened</small>' : ''}
        </button></li>`).join('')}</ul>
      <p class="tw-mail-source"><a href="${esc(r.linkedin)}" target="_blank" rel="noopener">Recommendations on LinkedIn</a></p>
    </div>`;
  const wireLetters = (r, returnTo) => {
    const tray = $('.tw-mail-tray', inner);
    if (returnTo !== undefined) tray.querySelector(`[data-letter="${returnTo}"]`).focus();
    tray.addEventListener('click', (event) => {
      const button = event.target.closest('[data-letter]');
      if (button) openEnvelope(r, Number(button.dataset.letter));
    });
  };
  const openEnvelope = (r, i) => {
    const [name, org, quote] = r.letters[i];
    const button = inner.querySelector(`[data-letter="${i}"]`);
    const item = button.parentElement;
    const previous = inner.querySelector('.tw-open-mail');
    const closing = previous?.parentElement === item;
    if (previous) {
      previous.parentElement.querySelector('button').setAttribute('aria-expanded', 'false');
      previous.remove();
    }
    if (closing) return;
    button.setAttribute('aria-expanded', 'true');
    const paper = document.createElement('article');
    paper.className = 'tw-open-mail tw-letter-sheet';
    paper.style.setProperty('--letter-ink', letterInks[i % letterInks.length]);
    paper.innerHTML = `<p class="tw-letter-to">To Ajay Sommi</p>
      <h3 class="tw-letter-title" tabindex="-1">A letter from ${esc(name)}</h3>
      <blockquote>${esc(quote)}</blockquote>
      <p class="tw-letter-signature">${esc(name)}<span>${esc(org)}</span></p>`;
    item.insertBefore(paper, button);
    paper.querySelector('h3').focus({preventScroll:true});
    const inset = Math.min(72, inner.clientHeight * .14);
    const offset = paper.getBoundingClientRect().top - inner.getBoundingClientRect().top - inset;
    if (offset < 0 || offset > inner.clientHeight * .2) {
      inner.scrollBy({ top: offset, behavior: reduced ? 'instant' : 'smooth' });
    }
    openedLetters.add(i);
    $('.tw-hot[data-id="recs"] .tw-mailbox', scene).classList.add('seen');
  };
  // where each place lives on the web (the same links as the classic site's logo strip)
  const SITES = {
    adt: ['adt.com', 'https://en.wikipedia.org/wiki/ADT_Inc.'], hunter: ['hunter.com', 'https://www.hunter.com'],
    jm: ['JM Family', 'https://en.wikipedia.org/wiki/JM_Family_Enterprises'], toyota: ['Southeast Toyota', 'https://en.wikipedia.org/wiki/Southeast_Toyota_Distributors'],
    fics: ['FICS Research', 'https://fics.institute.ufl.edu'], shiva: ['shivarobotics.com', 'https://www.shivarobotics.com'], rfa: ['roboticsforall.net', 'https://www.roboticsforall.net'], edu: ['ufl.edu', 'https://www.ufl.edu']
  };
  SITES.adt[0] = 'About ADT'; SITES.jm[0] = 'About JM Family'; SITES.toyota[0] = 'About Southeast Toyota';
  const rest = (r, links) => `
      ${r.about ? `<p class="tw-p-about">${esc(r.about)}</p>` : ''}
      <p class="tw-p-text">${esc(r.text)}</p>
      ${r.quote ? `<blockquote class="tw-p-quote">“${esc(r.quote)}”</blockquote>` : ''}
      ${r.photos.length ? `<div class="tw-p-pics">${r.photos.map((s) => `<button type="button" aria-label="Open photo"><img src="${s}" alt="" loading="lazy" decoding="async" /></button>`).join('')}</div>` : ''}
      ${r.steps ? `<ol class="tw-p-steps">${r.steps.map(([f, t, c]) => `<li><button type="button" aria-label="Open photo"><img src="${f}" alt="" loading="lazy" decoding="async" /></button><div><b>${esc(t)}</b><span>${esc(c)}</span></div></li>`).join('')}</ol>` : ''}
      ${r.stats.length ? `<ul class="tw-p-stats">${r.stats.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul>` : ''}
      ${links.length ? `<div class="tw-p-links"><h4>How it connects</h4>${links.map(([a, b, long]) => { const o = D.roles[a === r.id ? b : a]; return `<button type="button" class="tw-p-link" data-go="${o.id}" style="--lt:${o.tint}"><b>${esc(nameOf(o))} ${yy(o)}</b> ${esc(long)}</button>`; }).join('')}</div>` : ''}
      ${r.url ? `<p class="tw-p-gos"><a class="tw-p-go" href="${esc(r.url)}" target="_blank" rel="noopener">See the code ↗</a></p>` : ''}
      ${r.go ? `<p class="tw-p-gos">${r.go.map(([t, u]) => `<a class="tw-p-go" href="${esc(u)}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${esc(t)}</a>`).join('')}</p>` : ''}
      ${r.tags.length ? `<ul class="tw-p-tags">${r.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;
  /* The card's shell (its kind, tint, width and neighbours) is set the moment
     a place is chosen, so the camera can frame it; the contents are built
     once the camera is under way (see open()). */
  const dress = (r) => {
    panel.style.setProperty('--tint', r.tint);
    panel.classList.toggle('tw-postcard', !!r.postcard);
    panel.classList.toggle('tw-mail-panel', !!r.letters);
    const side = !r.postcard && !r.letters && /^p-/.test(r.id);
    const oc = side && (/ · /.test(r.role) ? r.role.split(' · ')[0] : 'Side project') === 'Off the clock';
    panel.classList.toggle('tw-oc', oc);
    panel.classList.toggle('tw-oc-one', oc && !r.steps && r.photos.length === 1);
    panel.classList.toggle('tw-oc-two', oc && !r.steps && r.photos.length === 2);
    if (r.postcard || r.letters) { prevB.hidden = nextB.hidden = true; return; }
    const i = D.order.indexOf(r.id), p = D.roles[D.order[i - 1]], n = D.roles[D.order[i + 1]];
    prevB.hidden = !p; nextB.hidden = !n;
    if (p) { $('span', prevB).textContent = p.school ? 'UF' : p.short; prevB.dataset.id = p.id; }
    if (n) { $('span', nextB).textContent = n.school ? 'UF' : n.short; nextB.dataset.id = n.id; }
    nextB.style.marginLeft = 'auto';
  };
  // Cache misses and evicted images still get a placeholder on open.
  const photosIn = (root) => {
    for (const img of root.querySelectorAll('img')) {
      if (img.complete && img.naturalWidth) continue;
      img.classList.add('tw-wait');
      const show = () => img.classList.remove('tw-wait');
      img.addEventListener('error', show, { once: true });
      (img.decode ? img.decode() : Promise.reject()).then(show, () => img.addEventListener('load', show, { once: true }));
    }
  };
  const render = (r) => {
    dress(r);
    const links = linksOf(r.id);
    if (r.postcard) {
      inner.innerHTML = postcard(r);
      photosIn(inner);
      $$('.tw-pc-snap button', inner).forEach((b) => b.addEventListener('click', () => lightbox(b.querySelector('img').src)));
      return;
    }
    if (r.letters) {
      inner.innerHTML = letters(r);
      photosIn(inner);
      wireLetters(r);
      return;
    }
    const side = /^p-/.test(r.id);
    const [kind, subj] = side ? (/ · /.test(r.role) ? r.role.split(' · ') : ['Side project', r.role]) : [];
    inner.innerHTML = side ? `
      <div class="tw-p-eyebrow"><span class="tw-p-chip">${esc(kind)}</span></div>
      <h3 class="tw-p-sideh">${esc(r.org)}</h3>
      ${subj ? `<p class="tw-p-subj">${esc(subj.charAt(0).toUpperCase() + subj.slice(1))}</p>` : ''}
      ${r.when ? `<p class="tw-p-stack">${esc(r.when)}</p>` : ''}` + rest(r, links) : `
      <div class="tw-p-top"><span class="tw-p-logo">${r.logo ? logo(r.logo) : r.gator ? `<img src="${r.gator}" alt="" style="max-height:42px" />` : ''}</span><span class="tw-p-yr">${yy(r)}</span></div>
      <h3>${esc(r.org)}</h3>
      <p class="tw-p-role">${esc(r.role)}</p>
      ${r.when || r.where ? `<p class="tw-p-meta">${r.when ? `<span><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3.2" width="12" height="10.6" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.6 6.6h10.8M5.4 1.8v2.8M10.6 1.8v2.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>${esc(r.when.replace(' to ', ' – '))}</span>` : ''}${r.where ? `<span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.6s4.8-4.4 4.8-8.2A4.8 4.8 0 0 0 3.2 6.4c0 3.8 4.8 8.2 4.8 8.2z" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="6.4" r="1.7" fill="currentColor"/></svg>${esc(r.where)}</span>` : ''}</p>` : ''}
      ${SITES[r.id] ? `<p class="tw-p-site"><a href="${SITES[r.id][1]}" target="_blank" rel="noopener">${esc(SITES[r.id][0])}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5h6.5V10M12.2 3.8 4 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></a></p>` : ''}
` + rest(r, links);
    photosIn(inner);
    $$('.tw-p-link', inner).forEach((b) => b.addEventListener('click', () => open(b.dataset.go)));
    $$('.tw-p-pics button, .tw-p-steps button', inner).forEach((b) => b.addEventListener('click', () => lightbox(b.querySelector('img').src)));
  };

  // A photo from a card opens over the whole window; a click or Esc puts it back.
  const lightbox = (src, caption) => {
    const lb = document.createElement('div');
    lb.className = 'tw-lightbox';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-label', 'Photo');
    lb.innerHTML = `<img src="${esc(src)}" alt="" /><button type="button" class="tw-lb-x ui-close" aria-label="Close photo"></button>`;
    lb.addEventListener('click', () => { lb.classList.add('out'); setTimeout(() => lb.remove(), 220); });
    if (caption) { const note = document.createElement('p'); note.textContent = caption; lb.appendChild(note); lb.classList.add('captioned'); }
    document.body.appendChild(lb);
  };
  let keepsake = null;
  const photos = {
    baby: {
      file: 'baby-photo.webp', width: 1500, height: 1125,
      label: 'Camry childhood photo', alt: 'Me as a baby in the plaid car seat.',
      caption: 'I was only a few months old when my family brought me home in our green ’96 Camry, in that plaid car seat.',
    },
    trike: {
      file: 'trike-photo.webp', width: 640, height: 480, label: 'Tricycle photo',
      alt: 'Me as a child with the red and blue tricycle.',
    },
  };
  async function warmTown() {
    const sources = new Set();
    const add = src => { if (src && !src.startsWith('data:')) sources.add(src); };
    for (const selector of ['.tw-slice:not(.tw-culled) image', 'image']) {
      for (const node of $$(selector, scene)) add(node.getAttribute('href'));
    }
    const addLogo = name => { if (name) add('assets/logos/opt/' + name + '.webp'); };
    for (const role of Object.values(D.roles)) {
      role.photos?.forEach(add);
      role.steps?.forEach(([src]) => add(src));
      role.logo?.forEach(addLogo);
      role.letters?.forEach(letter => addLogo(letter[3]));
      add(role.gator);
    }
    for (const photo of Object.values(photos)) add('assets/images/town/' + photo.file);
    add('assets/images/resume-page.webp');
    add('assets/images/town/reset-town.png');

    // A small pool avoids a burst of simultaneous full-size decodes.
    // Keep the decoded pictures reachable through the opening flight.
    const queue = sources.values();
    const pictures = [];
    let complete = 0;
    async function worker() {
      for (const src of queue) {
        const image = new Image();
        pictures.push(image);
        image.decoding = 'async';
        image.src = src;
        try { await image.decode(); } catch { /* A missing image cannot lock the entrance. */ }
        loader.townProgress = ++complete / sources.size;
      }
    }
    await Promise.all(Array.from({ length: 5 }, worker));
    return pictures;
  }
  const keepsakeFrame = () => {
    const { item, card } = keepsake;
    const [x, y] = item.dataset.anchor.split(' ').map(Number);
    // Both transforms must come from the same SVG viewport. A neighboring
    // slice can have a different cached viewBox just after returning to town.
    const matrix = item.ownerSVGElement.getCTM().inverse().multiply(item.getCTM());
    const p = new DOMPoint(x, y).matrixTransform(matrix);
    const bounds = item.getBBox();
    const right = new DOMPoint(bounds.x + bounds.width, y).matrixTransform(matrix);
    const w = Math.min(vw, Math.max(205, 225 * vw / 900)), h = w * vh / vw;
    const toWorld = w / stage.clientWidth;
    const gap = clamp(stage.clientWidth * .04, 28, 72);
    return [right.x - (card.offsetLeft - gap) * toWorld, p.y - h * .5, w, h];
  };
  const settleKeepsake = () => {
    if (!keepsake?.imageReady || !keepsake.cameraReady || tw.classList.contains('memory-settled')) return;
    tw.classList.add('memory-settled');
    $('.tw-memory-close', keepsake.card).focus({ preventScroll: true });
  };
  const closeKeepsake = (restoreFocus = false, returnView = true) => {
    if (!keepsake) return;
    const { item, card } = keepsake;
    keepsake = null;
    item.classList.remove('memory-open');
    item.setAttribute('aria-expanded', 'false');
    card.remove();
    tw.classList.remove('memory-view', 'memory-settled');
    if (returnView) tween(view(), 700, ease, undefined, { streetReturn: true });
    else {
      stopCamera();
      zoomUntil = 0;
      scene.classList.remove('tw-moving', 'tw-zooming', 'tw-glide');
    }
    if (restoreFocus) item.focus({ preventScroll: true });
  };
  const openKeepsake = (item) => {
    if (keepsake?.item === item) { closeKeepsake(true); return; }
    if (cur === 'adt') return;
    if (cur) close();
    closeKeepsake(false, false);
    cancelAnimationFrame(glide); glideStop();
    hideLabel(); glow(null); over = null;
    const photo = photos[item.dataset.memory];
    const card = document.createElement('aside');
    card.className = 'tw-memory-card';
    if (photo.caption) card.classList.add('has-caption');
    card.style.setProperty('--photo-ratio', photo.width / photo.height);
    card.setAttribute('aria-label', photo.label);
    card.innerHTML = `<div class="tw-memory-header">
        <button class="tw-memory-close ui-close" type="button" aria-label="Close photo"></button>
      </div>
      <img src="assets/images/town/${photo.file}" alt="${esc(photo.alt)}" width="${photo.width}" height="${photo.height}">
      ${photo.caption ? `<p>${esc(photo.caption)}</p>` : ''}`;
    stage.append(card);
    const opened = keepsake = { item, card, imageReady: false, cameraReady: false };
    item.classList.add('memory-open');
    item.setAttribute('aria-expanded', 'true');
    tw.classList.add('memory-view');
    $('.tw-memory-close', card).addEventListener('click', () => closeKeepsake(true));
    $('img', card).decode().catch(() => {}).then(() => {
      if (keepsake !== opened) return;
      opened.imageReady = true;
      settleKeepsake();
    });
    tween(keepsakeFrame(), 750, ease, () => {
      opened.cameraReady = true;
      settleKeepsake();
    });
  };
  $$('[data-memory]', scene).forEach((item) => {
    const rim = item.querySelector('.tw-keepsake-rim');
    item.setAttribute('aria-expanded', 'false');
    rim.setAttribute('filter', fitted(rim, item.dataset.memory === 'trike' ? 'twHalo-toyota' : 'twHalo-vc'));
    item.addEventListener('pointerenter', () => item.classList.add('memory-hover'));
    item.addEventListener('pointerleave', () => item.classList.remove('memory-hover'));
    const show = (e) => {
      e.stopPropagation();
      if (dragged && e.type === 'click') return;
      if (intro) return;
      openKeepsake(item);
    };
    item.addEventListener('click', show);
    item.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(e); } });
  });
  let panelOpenFrame = 0, panelHideTimer = 0, fillTimer = 0, openCount = 0, contentSwap;
  const open = (id) => {
    const r = D.roles[id];
    if (!r) return;
    closeKeepsake(false, false);
    if (r.special) { timeTravel(); return; }
    const wasOpen = !!cur;
    cur = id;
    const z = zoomOf(id), left = z[0] + z[2] / 2 > vb[0] + vb[2] / 2;
    cancelAnimationFrame(glide); glideStop();
    // when the card closes, the street is left centred on this place
    camX = clamp(z[0] + z[2] / 2 - vw / 2, 0, Math.max(0, WORLD - vw));
    panel.classList.toggle('left', left);
    cancelAnimationFrame(panelOpenFrame);
    clearTimeout(panelHideTimer); clearTimeout(fillTimer);
    panel.hidden = false;
    contentSwap?.cancel();
    // The shell decides the card's width, and so the framing, before
    // anything else on the page has changed.
    dress(r);
    const to = frame(z, left);
    // Laying out a card's text and photos is the biggest piece of work in
    // an open. It waits until the camera is running on the compositor, so
    // it can no longer hold up the first frames of the zoom.
    let filled = false;
    const visit = ++openCount;
    const fill = () => {
      if (filled || visit !== openCount || cur !== id) return;
      clearTimeout(fillTimer);
      filled = true;
      inner.scrollTop = 0;
      render(r);
      if (wasOpen && !reduced) {
        contentSwap = inner.animate([
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'none' }
        ], { duration: 450, easing: 'cubic-bezier(.2, .8, .2, 1)' });
      }
    };
    if (reduced) fill();
    else fillTimer = setTimeout(fill, 240);
    panelOpenFrame = requestAnimationFrame(() => {
      if (cur !== id) return;
      panel.classList.add('open');
      tween(to, wasOpen ? 750 : 900, ease, undefined, { onStart: () => setTimeout(fill, 0) });
    });
    tw.classList.add('zoomed');
    // the Civic's hood swings up while its stop is open
    tw.classList.toggle('hood', id === 'p-civic');
    hots.forEach((x) => x.classList.toggle('tw-cur', x.dataset.id === id));
    if (lit !== id) { glow(null); glow(id); } else if (halos[id]) { halos[id].classList.add('keep'); halos[id]._lite.classList.add('keep'); }
    if (id === 'jm') { arrived = true; tw.classList.add('arrive', 'parked'); }
    chips.forEach((c) => c.classList.toggle('on', c.dataset.id === id));
    const pin = $(`.tw-pin[data-id="${id}"]`, scene); if (pin) pin.classList.add('seen');
    hideLabel(); panL.classList.remove('on'); panR.classList.remove('on');
  };
  const close = () => {
    if (!cur) return;
    const showroomReturn = cur === 'adt' || cur === 'toyota';
    cur = null;
    tw.classList.remove('hood');
    cancelAnimationFrame(panelOpenFrame);
    panel.classList.remove('open');
    clearTimeout(fillTimer); openCount++;
    panelHideTimer = setTimeout(() => { if (!cur) { panel.hidden = true; inner.replaceChildren(); } }, 360);
    tween(view(), 800, ease, undefined, { streetReturn: true, showroomReturn });
    tw.classList.remove('zoomed');
    hots.forEach((x) => x.classList.remove('tw-cur'));
    glow(null); over = null;
    chips.forEach((c) => c.classList.remove('on'));
  };

  // ADT is a read-only stop. Catch outside clicks before scene objects can
  // interpret them as clicks on a landmark or as damage.
  stage.addEventListener('click', (event) => {
    if (cur !== 'adt' || dragged || panel.contains(event.target)) return;
    event.stopPropagation();
    close();
  }, true);
  // Clicking off the open place steps back out; clicking the place itself
  // again plays with it (see the damage, below).
  hots.forEach((h) => h.addEventListener('click', (e) => {
    e.stopPropagation(); if (dragged) return;
    if (keepsake) { closeKeepsake(); return; }
    if (cur === h.dataset.id) poke(h.dataset.id, e);
    // Hunter's stop sits on the dealership. Clicking off returns to the street.
    else if (cur === 'hunter') close();
    else open(h.dataset.id);
  }));
  stickers.forEach((n) => {
    n.addEventListener('click', (e) => { e.stopPropagation(); if (!dragged && cur !== 'adt') open('adt'); });
  });
  chips.forEach((c) => {
    c.addEventListener('click', () => { open(c.dataset.id); stage.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' }); });
    c.addEventListener('mouseenter', () => { if (!cur) glow(c.dataset.id); });
    c.addEventListener('mouseleave', () => { if (!cur) glow(null); });
  });
  $('.tw-x', panel).addEventListener('click', close);
  prevB.addEventListener('click', () => open(prevB.dataset.id));
  nextB.addEventListener('click', () => open(nextB.dataset.id));
  scene.addEventListener('click', () => { if (!dragged) { if (keepsake) closeKeepsake(); else close(); } });
  document.addEventListener('keydown', (e) => {
    if (!/^(Escape|Arrow.*|Page.*|Home|End)$/.test(e.key)) return;
    if ($('.tw-resume-dialog[open]') || !stage.clientWidth || e.target.closest('select, input, textarea, [role="menu"]')) return;
    if (keepsake) {
      if (e.key === 'Escape') closeKeepsake(true);
      if (/^Arrow|^Page|^Home$|^End$/.test(e.key)) e.preventDefault();
      return;
    }
    if (e.key === 'Escape' && !cur) { const big = $('.tw-lightbox'); if (big) { big.remove(); return; } }
    if ((intro || zooming()) && /^Arrow|^Page|^Home$|^End$/.test(e.key)) { e.preventDefault(); return; }
    if (!cur) {
      if (e.target.closest && e.target.closest('input, textarea')) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') explored = true;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        if (reduced) { glideBy(dir * vw * .08); return; }
        if (!e.repeat) glideBy(dir * vw * 0.1);
        keyDir = dir;
        if (!gRaf) { gT = performance.now(); gTo = gTo === null ? camX : gTo; gRaf = requestAnimationFrame(glideStep); }
      }
      return;
    }
    if (e.key === 'Escape') { const big = $('.tw-lightbox'); if (big) big.remove(); else close(); }
    else if (e.key === 'ArrowRight' && !nextB.hidden) open(nextB.dataset.id);
    else if (e.key === 'ArrowLeft' && !prevB.hidden) open(prevB.dataset.id);
  });

  /* ---------------------------------------------------------- hover */
  // What's under the pointer decides; a short grace period covers the
  // moment between one part and the next.
  const hideLabel = () => label.classList.remove('on');
  const showLabel = (id) => {
    if (id === 'tm') { hideLabel(); return; }
    const r = D.roles[id], s = stage.getBoundingClientRect();
    const hot = hots.find(item => item.dataset.id === id);
    const anchor = id === 'jm' ? hot?.querySelector('.tw-truckimg') :
      id === 'adt' ? hot?.querySelector('.tw-adtsign') :
      id === 'toyota' ? hot?.querySelector('.tw-facade') : bots[id]?.el || hot;
    if (!anchor) { hideLabel(); return; }
    const at = anchor.getBoundingClientRect();
    label.style.setProperty('--tint', r.tint);
    label.innerHTML = `<b>${yy(r)}</b>${esc(nameOf(r))}`;
    label.style.left = (at.left + at.width / 2 - s.left) + 'px';
    label.style.top = (at.top - s.top) + 'px';
    label.classList.add('on');
  };
  let over = null, offT = 0;
  let sliding = 0, pendingHover;
  const slid = () => {
    if (!sliding) { scene.classList.add('tw-moving'); hideLabel(); }
    clearTimeout(sliding);
    sliding = setTimeout(() => {
      sliding = 0;
      if (!zooming()) { scene.classList.remove('tw-moving'); syncActors(); queueRestage(); }
      if (pendingHover !== undefined) {
        const id = pendingHover;
        pendingHover = undefined;
        hoverTo(id);
      }
    }, 160);
  };
  const hoverTo = (id) => {
    if (intro || zooming() || document.documentElement.classList.contains('is-loading') || cur || keepsake) return;
    if (sliding) { pendingHover = id; return; }
    clearTimeout(offT);
    if (id) {
      if (id !== over) { over = id; showLabel(id); }
      // Skip expensive SVG filters when a pointer only crosses a stop.
      if (lit !== id) {
        offT = setTimeout(() => { if (over === id && !cur && !sliding && !zooming()) glow(id); }, 75);
      }
      return;
    }
    if (!over) return;
    offT = setTimeout(() => { over = null; glow(null); hideLabel(); }, 160);
  };
  const idAt = (t) => { if (!t || !t.closest) return null; if (t.closest('.tw-adtsticker')) return 'adt'; const h = t.closest('.tw-hot'); return h ? h.dataset.id : null; };
  scene.addEventListener('pointerover', (e) => { if (showRobot && !sliding && !zooming()) overCol = colOf(e); hoverTo(idAt(e.target)); });
  let colT = 0; scene.addEventListener('pointermove', (e) => { const n = performance.now(); if (showRobot && !sliding && !zooming() && n - colT > 45) { colT = n; overCol = colOf(e); } });
  scene.addEventListener('pointerout', (e) => hoverTo(idAt(e.relatedTarget)));

  /* ---------------------------------------------------------- the pointer */
  const head = $('.tw-cctv-head', scene), dish = $('.tw-dish', scene), eyes = $$('.tw-follow', scene);
  function pointerInWorld(e) {
    // The focused street stays fixed while the pointer or a text selection
    // moves. Only a camera change, resize, or damage shake can move its origin.
    const fixed = cur && !stage.classList.contains('tw-shake');
    const point = new DOMPoint(e.clientX, e.clientY);
    if (fixed && focusedPointerMatrix) return point.matrixTransform(focusedPointerMatrix);
    const matrix = world.getScreenCTM().inverse();
    if (fixed) focusedPointerMatrix = matrix;
    return point.matrixTransform(matrix);
  }
  let ptr = null;
  /* The security camera and the FICS dish sweep on their own. When the
     pointer is near, each turns to follow it; when the pointer goes, it eases
     back into its sweep from wherever it was looking (joining the sweep at the
     nearest point, so it never jumps). */
  const turner = (el, rest, swing, period, draw) => {
    const t = { aim: null, a: rest, phase: 0, from: rest, back: 1, rest };
    t.draw = (a) => {
      const transform = draw(a);
      if (el && transform !== t.lastTransform) {
        el.style.transform = transform;
        t.lastTransform = transform;
      }
    };
    t.step = (dt) => {
      if (!el || zooming()) return;
      if (t.aim !== null) {
        t.a += (t.aim - t.a) * (1 - Math.exp(-dt * (cur ? 26 : 9)));
        t.back = 0; t.from = t.a;
      } else {
        if (t.back === 0) {
          // start the sweep where it's already pointing, headed back to the middle
          const u = clamp((t.a - rest) / swing, -1, 1);
          t.phase = u > 0 ? Math.PI - Math.asin(u) : Math.asin(u);
        }
        t.phase += dt * 2 * Math.PI / period;
        const sweep = rest + swing * Math.sin(t.phase);
        t.back = Math.min(1, t.back + dt / 1.2);
        const k = t.back * t.back * (3 - 2 * t.back);
        t.a = t.from + (sweep - t.from) * k;
      }
      t.draw(t.a);
    };
    // with reduced motion there's no sweep: it simply looks, or rests
    t.set = (aim) => { t.aim = aim; if (reduced) t.draw(aim === null ? rest : aim); };
    return t;
  };
  const cctv = turner(head, -104, 22, 7, (a) => `rotate(${a.toFixed(2)}deg)`);
  const dishT = turner(dish, 0, 30, 9, (a) => `translate(0px, -16px) rotate(${a.toFixed(2)}deg)`);
  // A robot comes over when the pointer is near its patch, stops short of
  // it, and otherwise ambles about inside the patch.
  const steer = (b, dt, now) => {
    const [x0, x1, y0, y1] = b.box;
    const near = !b.scared && ptr && (!cur || (cur === "rjax" && b === bots.rjax)) && ptr.x > x0 - b.reach && ptr.x < x1 + b.reach && ptr.y > y0 - b.reach && ptr.y < y1 + b.reach;
    if (b.scared) { b.tx = x1; b.ty = y0; }
    else if (near) {
      const side = ptr.x >= b.x ? -1 : 1;
      b.tx = clamp(ptr.x + side * b.keep, x0, x1); b.ty = clamp(ptr.y, y0, y1);
    } else if (now > b.idleAt) { b.tx = x0 + Math.random() * (x1 - x0); b.ty = y0 + Math.random() * (y1 - y0); b.idleAt = now + 3500 + Math.random() * 4000; }
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy);
    const k = near || b.scared ? b.k * 1.4 : b.k * 0.5, damp = 2 * Math.sqrt(k);
    b.vx += (dx * k - b.vx * damp) * dt; b.vy += (dy * k - b.vy * damp) * dt;
    const sp = Math.hypot(b.vx, b.vy), cap = near ? b.max : b.scared ? b.max * 1.5 : b.max * 0.45;
    if (sp > cap) { b.vx *= cap / sp; b.vy *= cap / sp; }
    b.x = clamp(b.x + b.vx * dt, x0, x1); b.y = clamp(b.y + b.vy * dt, y0, y1);
    b.tilt += (clamp(b.vx * 0.14, -9, 9) * b.face - b.tilt) * Math.min(1, dt * 6);
    // Face the pointer when it's close, otherwise the way it's going.
    if (b.scared && d < 4) b.face = -1; else if (near) b.face = ptr.x >= b.x ? 1 : -1; else if (Math.abs(b.vx) > 4) b.face = b.vx > 0 ? 1 : -1;
    b.el.classList.toggle('still', sp < 3);
    if (near && !b.near) { b.el.classList.remove('hop'); void b.el.getBoundingClientRect(); b.el.classList.add('hop'); }
    b.near = near;
    b.el.classList.toggle('wave', near && sp < 6 && d < 6);
    placeBot(b);
    return near;
  };
  // The robots and alignment lift only repaint while that part of the block is in view.
  function tickActors(now) {
    actorFrame = 0;
    // During a camera tween, let the compositor move the existing artwork.
    // Resume the actors at the same pose once the view settles.
    if (!actorsRunning()) return;
    if (cur && lastE && !praf) consumePointer();
    const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
    if (dt > 0 && showRover && (!cur || bots.rfa.scared)) {
      if (!bots.rfa.dead) steer(bots.rfa, dt, now);
    }
    if (dt > 0 && showRobot && (!cur || cur === 'rjax')) {
      const close = !bots.rjax.dead && steer(bots.rjax, dt, now) && Math.hypot(ptr.x - bots.rjax.x, ptr.y - bots.rjax.y) < 230;
      const want = close ? [ptr.x, ptr.y] : TARGET;
      aim = [aim[0] + (want[0] - aim[0]) * Math.min(1, dt * 2.5), aim[1] + (want[1] - aim[1]) * Math.min(1, dt * 2.5)];
      aimCam();
    }
    if (dt > 0 && showLift) { liftTime += dt * 1000; lift(liftTime); }
    if (dt > 0 && showRobot) tintBeam(dt);
    if (dt > 0 && showCctv) cctv.step(dt);
    if (dt > 0 && showDish) dishT.step(dt);
    actorFrame = requestAnimationFrame(tickActors);
  }

  let praf = 0, lastE = null;
  function consumePointer() {
    praf = 0;
    const e = lastE;
    lastE = null;
    if (!e || sliding || zooming()) return;
    ptr = pointerInWorld(e);
    const dishOn = ptr.y < 376 || Math.hypot(ptr.x - 3080, ptr.y - 382) < 120;
    if (dishOn) {
      const a = Math.atan2(ptr.x - 3080, 382 - ptr.y) * 180 / Math.PI;
      dishT.set(clamp(a, -70, 70));
    } else dishT.set(null);
    if (ptr.y >= 330 && head) {
      let a = Math.atan2(338.5 - ptr.y, 1254 - ptr.x) * 180 / Math.PI;
      if (a > 90) a -= 360;
      cctv.set(clamp(a, -160, -30));
    } else cctv.set(null);
    if (showRover) {
      const fx = bots.rfa.face < 0 ? -1 : 1;
      const positions = eyes.map(el => el.getBoundingClientRect());
      eyes.forEach((el, i) => {
        const r = positions[i], dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
        el.style.transform = `translate(${(dx / d * 2.4 * fx).toFixed(2)}px, ${(dy / d * 2.4).toFixed(2)}px)`;
      });
    }
  }
  stage.addEventListener('pointermove', (e) => {
    if (cur && !showCctv && !showDish && !showRover) return;
    lastE = e;
    // In a close-up the already scheduled actor frame can use this sample
    // before drawing. A second callback added a frame of tracking latency.
    if (!praf && !(cur && actorFrame)) praf = requestAnimationFrame(consumePointer);
  });
  stage.addEventListener('pointerleave', () => {
    lastE = ptr = null;
    cancelAnimationFrame(praf);
    praf = 0;
    cctv.set(null);
    dishT.set(null);
    eyes.forEach((el) => { el.style.transform = ''; });
    if (!cur) { clearTimeout(offT); over = null; glow(null); hideLabel(); }
  });


  /* A swipe keeps the direction it started in: once two fingers move the
     street sideways, moving them up and down without lifting does nothing,
     until the trackpad has been still for a moment (its coasting counts as
     the same swipe). Sideways gets a little more travel, since a sideways
     swipe is shorter than an up-and-down one. */
  let wheelAxis = null, wheelLast = -1e9;
  const SIDE_GAIN = 1.35, SWIPE_GAP = 700;
  stage.addEventListener('wheel', (e) => {
    if (intro || cur || keepsake || e.ctrlKey || e.target.closest('.tw-wayfinding') || document.documentElement.classList.contains('is-loading')) return;
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? vw * scale : 1;
    const ax = Math.abs(e.deltaX), ay = Math.abs(e.deltaY);
    if (!ax && !ay || zooming()) return;
    e.preventDefault();
    if (!wheelAxis || e.timeStamp - wheelLast > SWIPE_GAP) wheelAxis = ax > ay ? 'x' : 'y';
    wheelLast = e.timeStamp;
    const d = wheelAxis === 'x' ? e.deltaX * k * SIDE_GAIN : e.deltaY * k;
    if (!d) return;
    explored = true;
    glideBy(d / scale);
  }, { passive: false });
  let drag = null, dragged = false, dragFrame = 0;
  const paintDrag = () => {
    dragFrame = 0;
    if (!drag || !dragged) return;
    camX = clamp(drag.cam - (drag.lastX - drag.startX) / scale, 0, Math.max(0, WORLD - vw));
    explored = true;
    slid(); placeVB(view(), true);
  };
  const veil = document.createElement('div');
  veil.className = 'tw-drag-veil';
  veil.setAttribute('aria-hidden', 'true');
  stage.append(veil);
  scene.addEventListener('selectstart', e => e.preventDefault());
  scene.addEventListener('dragstart', e => e.preventDefault());
  scene.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    dragged = false;
    if (intro || cur || keepsake || zooming()) return;
    cancelAnimationFrame(glide); glideStop();
    if (e.pointerType === 'mouse') e.preventDefault();
    drag = { startX: e.clientX, lastX: e.clientX, cam: camX, id: e.pointerId, time: e.timeStamp, speed: 0 };
  });
  addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!dragged && Math.abs(e.clientX - drag.startX) < 6) return;
    if (!dragged) {
      dragged = true; tw.classList.add('dragging');
      scene.setPointerCapture(e.pointerId);
    }
    const dt = Math.max(4, e.timeStamp - drag.time);
    const velocity = clamp((drag.lastX - e.clientX) / dt, -2.4, 2.4);
    drag.speed += (velocity - drag.speed) * (1 - Math.exp(-dt / 25));
    drag.time = e.timeStamp; drag.lastX = e.clientX;
    if (!dragFrame) dragFrame = requestAnimationFrame(paintDrag);
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    cancelAnimationFrame(dragFrame); paintDrag();
    if (e.type === 'pointerup' && dragged && !reduced && e.timeStamp - drag.time < 75) {
      glideBy(drag.speed * 150 / scale);
    }
    drag = null; tw.classList.remove('dragging');
    setTimeout(() => { dragged = false; }, 0);
  };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);
  scene.addEventListener('lostpointercapture', endDrag);
  panL.addEventListener('click', () => { if (!keepsake && !zooming()) panTo(camX - vw * 0.6); });
  panR.addEventListener('click', () => { if (!keepsake && !zooming()) panTo(camX + vw * 0.6); });
  const themeB = $('.tw-theme', tw);
  if (themeB) themeB.addEventListener('click', () => { const b = document.getElementById('themeBtn'); if (b) b.click(); });

  if (reduced) { arrived = true; tw.classList.add('arrive', 'parked'); }
  addEventListener('resize', () => {
    if (!stage.clientWidth || !stage.clientHeight) return;
    measure();
    if (!intro && scene.classList.contains('tw-zooming')) {
      stopCamera();
      zoomUntil = 0;
      scene.classList.remove('tw-moving', 'tw-zooming', 'tw-glide');
    }
    if (keepsake) {
      setVB(keepsakeFrame());
      keepsake.cameraReady = true;
      settleKeepsake();
    } else if (cur) {
      setVB(frame(zoomOf(cur), panel.classList.contains('left')));
    } else {
      setVB(view());
    }
  });
  /* ---------------------------------------------------------- the compact bar */
  // Home (and the logo) slide back to the visitor center; the weather and
  // the menu open small lists under the bar.
  const goHome = () => { closeKeepsake(false, false); if (cur) { camX = homeX(); close(); } else panTo(homeX(), 1100); };
  const brand = document.querySelector('header.nav .brand');
  if (brand) brand.addEventListener('click', (e) => { if (!matchMedia('(min-width: 720px) and (hover: hover) and (pointer: fine)').matches) return; e.preventDefault(); goHome(); });
  const pops = [['twWx', 'twWxPop'], ['twMenu', 'twMenuPop']].map(([b, p]) => [document.getElementById(b), document.getElementById(p)]).filter(([b, p]) => b && p);
  const shut = () => pops.forEach(([b, p]) => { p.hidden = true; b.setAttribute('aria-expanded', 'false'); });
  pops.forEach(([b, p]) => b.addEventListener('click', (e) => { e.stopPropagation(); const was = !p.hidden; shut(); if (!was) { p.hidden = false; b.setAttribute('aria-expanded', 'true'); } }));
  document.addEventListener('click', (e) => { if (!e.target.closest('.tw-popwrap')) shut(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
  const repairButton = $('#twRepair');
  repairButton.addEventListener('click', () => {
    const hadFocus = document.activeElement === repairButton;
    shut();
    repair();
    if (hadFocus) $('#twMenu').focus();
  });
  const exit = $('.tw-exit', scene);
  if (exit) exit.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (dragged) return; if (window.hopTo) window.hopTo('classic.html'); else location.href = 'classic.html'; });

  /* ---------------------------------------------------------- the time machine */
  // Its display rolls through the eras it can take you to.
  const tmYr = $('.tw-tm-yr', scene);
  if (tmYr && !reduced) { const ys = ['1977', '1984', '1998', '2007']; let k = 0; setInterval(() => { k = (k + 1) % ys.length; tmYr.textContent = ys[k]; }, 1400); }
  // Stepping in plays the standard site's own trip to the eras: the mark
  // flies from the bar to the middle and the era picker loads (hop.js).
  function timeTravel() {
    if (window.hopTo) window.hopTo('eras.html'); else location.href = 'eras.html';
  }

  /* ---------------------------------------------------------- weather */
  // Clear, rain, snow or fall. The falling things are drawn on a canvas
  // over the street. What settles (snow on the roofs, the cars, the letters
  // and the lawn; the leaves turning) builds up a step every half second,
  // and melts off the same way when the weather changes: a few steps cost
  // far less than redrawing the whole street every frame. In the snow the
  // rover shivers, then puts on its jacket and beanie.
  const wxc = $('.tw-wx', stage), rover = bots.rfa.el, wctx = wxc.getContext('2d');
  let wx = 'clear', parts = [], wxRaf = 0, wxLast = 0, coldT = 0, wxCam = null;
  let snowV = 0, fallV = 0, settleT = 0;
  let settleAt = 0;
  // Keep weather changes off the thousands of unrelated SVG descendants.
  // The lawn snow rectangle already covers the flowers. Changing --snow
  // on their parent also invalidates hundreds of SVG <use> instances.
  const snowSurfaces = $$('.tw-leaf, .tw-leaf2, .tw-pine1, .tw-pine2, .tw-tuft, .tw-snowcap, .tw-roof-snow, .tw-snowground, .tw-snowslope, .tw-snowimg, .tw-textsnow', scene).filter(el => !el.closest('#twMeadowSpray'));
  const fallSurfaces = $$('.tw-leaf, .tw-leaf2, .tw-grass, .tw-tuft', scene).filter(el => !el.closest('#twMeadowSpray'));
  const settle = () => {
    const ts = wx === 'snow' ? 1 : 0, tf = wx === 'fall' ? 1 : 0;
    const now = performance.now(), dt = settleAt ? Math.min(0.6, (now - settleAt) / 1000) : 0; settleAt = now;
    const previousSnow = snowV, previousFall = fallV;
    snowV = reduced ? ts : snowV + clamp(ts - snowV, -0.3 * dt, 0.066 * dt);
    fallV = reduced ? tf : fallV + clamp(tf - fallV, -0.4 * dt, 0.18 * dt);
    if (previousSnow !== snowV) for (const el of snowSurfaces) el.style.setProperty('--snow', snowV.toFixed(3));
    if (previousFall !== fallV) for (const el of fallSurfaces) el.style.setProperty('--fall', fallV.toFixed(3));
    tw.classList.toggle('snowy', snowV > 0.002);
    if (Math.abs(ts - snowV) < 0.002 && Math.abs(tf - fallV) < 0.002) { clearInterval(settleT); settleT = 0; }
  };
  // the canvas at the screen's own size (one pixel per point is plenty for rain and snow)
  const sizeWx = () => { wxc.width = stage.clientWidth; wxc.height = stage.clientHeight; };
  const spawn = (mode, any) => {
    const w = wxc.width, h = wxc.height, y = any ? Math.random() * h : -20;
    const z = 0.75 + Math.random() * 0.45;
    if (mode === 'snow') return { x: Math.random() * w, y, z, vx: 0, r: (1 + Math.random() * 2.4) * z, vy: (28 + Math.random() * 46) * z, ph: Math.random() * 6.3, sw: 10 + Math.random() * 22 };
    if (mode === 'rain') return { x: Math.random() * (w + 200), y, z, vx: 0, l: (10 + Math.random() * 12) * z, vy: (820 + Math.random() * 380) * z };
    return { x: Math.random() * w, y, z, vx: 0, r: 3.4 + Math.random() * 2.8, vy: 36 + Math.random() * 40, ph: Math.random() * 6.3, sw: 30 + Math.random() * 40, rot: Math.random() * 6.3, c: ['#e9952f', '#c2541c', '#d9b13b', '#a8401a'][(Math.random() * 4) | 0] };
  };
  const wxLoop = (t) => {
    const dt = Math.min(0.05, (t - (wxLast || t)) / 1000); wxLast = t;
    const c = wctx, w = wxc.width, h = wxc.height;
    c.clearRect(0, 0, w, h);
    const night = isNight();
    // how far the street moved since the last frame, on screen
    let dx = 0;
    if (wxCam && Math.abs(vb[2] - wxCam[1]) < 0.01) dx = (vb[0] - wxCam[0]) * (w / vb[2]);
    wxCam = [vb[0], vb[2]];
    const wake = dt > 0 ? clamp(dx / dt, -4000, 4000) : 0, decay = Math.exp(-dt * 2.2);
    if (wx === 'snow') { c.fillStyle = night ? 'rgba(235,240,255,.9)' : 'rgba(255,255,255,.95)'; c.beginPath(); }
    else if (wx === 'rain') { c.strokeStyle = night ? 'rgba(170,190,230,.45)' : 'rgba(90,120,160,.45)'; c.lineWidth = 1.2; c.beginPath(); }
    for (let i = 0; i < parts.length; i++) {
      let p = parts[i];
      p.x -= dx * p.z;
      p.vx = p.vx * decay + wake * 0.26 * p.z * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt - Math.abs(p.vx) * dt * (wx === 'rain' ? 0.05 : 0.35);
      if (p.x < -40) p.x += w + 80; else if (p.x > w + 40) p.x -= w + 80;
      if (p.y > h + 20) { p = parts[i] = spawn(wx, false); }
      if (wx === 'snow') { p.ph += dt * 1.3; const x = p.x + Math.sin(p.ph) * p.sw; c.moveTo(x + p.r, p.y); c.arc(x, p.y, p.r, 0, 6.283); }
      else if (wx === 'rain') { p.x -= p.vy * 0.16 * dt; const sk = 0.16 - p.vx / p.vy; c.moveTo(p.x, p.y); c.lineTo(p.x + p.l * sk, p.y - p.l); }
      else { p.ph += dt * 1.6; p.rot += dt * 2; const x = p.x + Math.sin(p.ph) * p.sw; c.save(); c.translate(x, p.y); c.rotate(p.rot); c.fillStyle = p.c; c.beginPath(); c.ellipse(0, 0, p.r * 1.6, p.r * 0.8, 0, 0, 6.283); c.fill(); c.restore(); }
    }
    if (wx === 'snow') c.fill(); else if (wx === 'rain') c.stroke();
    wxRaf = requestAnimationFrame(wxLoop);
  };
  const setWeather = (mode) => {
    if (!['clear', 'rain', 'snow', 'fall'].includes(mode)) return;
    wx = mode;
    tw.classList.remove('wx-rain', 'wx-snow', 'wx-fall');
    if (mode !== 'clear') tw.classList.add('wx-' + mode);
    document.querySelectorAll('#twWxPop [data-wx]').forEach((b) => { const on = b.dataset.wx === mode; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    cancelAnimationFrame(wxRaf); wxLast = 0; wxCam = null;
    clearTimeout(coldT);
    clearInterval(settleT); settleAt = performance.now();
    settleT = setInterval(settle, 400);
    settle();
    wxGrey = mode === 'rain' ? 0.5 : mode === 'snow' ? 0.32 : 0; barSet = ''; paintBar();
    rover.classList.remove('cold', 'jacket');
    if (mode === 'snow') { rover.classList.add('cold'); coldT = setTimeout(() => rover.classList.add('jacket'), 3200); }
    sizeWx();
    const n = mode === 'snow' ? 190 : mode === 'rain' ? 240 : mode === 'fall' ? 34 : 0;
    parts = Array.from({ length: reduced ? Math.round(n / 4) : n }, () => spawn(mode, true));
    wxRaf = 0;
    if (n && visible) wxRaf = requestAnimationFrame(wxLoop); else wctx.clearRect(0, 0, wxc.width, wxc.height);
    tw.classList.toggle('wx-on', !!n);
  };
  document.querySelectorAll('#twWxPop [data-wx]').forEach((b) => b.addEventListener('click', () => { setWeather(b.dataset.wx); shut(); }));
  addEventListener('resize', () => { if (wx !== 'clear') sizeWx(); });

  let stageInView = true;
  const syncVisibility = () => {
    visible = stageInView && !document.hidden;
    scene.classList.toggle('tw-paused', !visible);
    if (!visible) {
      cancelAnimationFrame(actorFrame);
      cancelAnimationFrame(wxRaf);
      actorFrame = wxRaf = wxLast = 0;
      wxCam = null;
    } else {
      syncActors();
      if (parts.length && !wxRaf) wxRaf = requestAnimationFrame(wxLoop);
    }
  };
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    stageInView = entry.isIntersecting;
    syncVisibility();
  }).observe(stage);
  document.addEventListener('visibilitychange', syncVisibility);

  /* ---------------------------------------------------------- the damage */
  // Click a place again while you're looking at it and it takes the hit.
  // The Civic's windows shatter and its bumpers fall off; the MacBook's
  // screen breaks, then it catches fire. Three hits on a showroom pane
  // shatter it and set off the alarm: the
  // lights inside go out but for a red emergency light in the corner and a
  // white strobe, the ADT sign lights up, the rover runs for its corner, the
  // police come; a car hit through the broken glass goes off too. A car on
  // the truck with broken glass, sets off its own alarm. Malachowsky's
  // windows crack and give way, one at a time; the HawkEye's screen and the
  // BetAI TV break (the TV once its window is gone); the house's windows and
  // its door give in if you keep at them, its ADT sign lights up and the
  // police come. Other glass can crack too. A fresh visit always
  // starts clean.
  const fresh = () => ({ civ: { fb: 0, rb: 0 }, mac: 0, toy: 0, cars: {}, police: 0, tcars: {}, hk: 0, tv: 0, hdoor: 0, home: 0 });
  let dmg = fresh();
  const hits = {};
  const damaged = () => paneHits || dmg.mac || dmg.toy || dmg.civ.fb || dmg.civ.rb || Object.keys(hits).length || Object.keys(dmg.tcars).length || dmg.hk || dmg.hdoor;
  const save = () => { repairButton.hidden = !damaged(); };
  const localPt = (el, e) => { const q = world.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; return q.matrixTransform(el.getScreenCTM().inverse()); };
  const inPoly = (x, y, poly) => { let o = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
  const seeded = (n) => { let v = Math.abs(Math.floor(n * 9301 + 49297)) % 2147483646 + 1; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
  const NSel = (tag, attrs) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
  const refresh = (id) => { if (halos[id]) { halos[id].remove(); halos[id]._lite.remove(); delete halos[id]; } if (lit === id) { lit = null; glow(id); } };
  const add = (g, html) => { g.insertAdjacentHTML('beforeend', html); };
  // glass falling out of a window that gives way, down to the ground
  const fallShards = (g, poly, ground) => {
    if (reduced) return;
    const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys);
    const n = clamp(Math.round((x1 - x0) / 2.4), 5, 12);
    for (let i = 0; i < n; i++) {
      const x = x0 + Math.random() * (x1 - x0), y = y1 - Math.random() * 6;
      const sh = NSel('path', { d: `M${x.toFixed(2)} ${y.toFixed(2)} l${(1 + Math.random() * 1.6).toFixed(2)} ${(-1 - Math.random()).toFixed(2)} l${(0.4 + Math.random()).toFixed(2)} ${(1.6 + Math.random()).toFixed(2)} z`, class: 'tw-fallshard', style: `--fx:${((Math.random() - 0.5) * 14).toFixed(1)}px;--fy:${(ground - y + Math.random() * 3).toFixed(1)}px;--fr:${(Math.random() * 400 - 200).toFixed(0)}deg;animation-delay:${(Math.random() * 0.15).toFixed(2)}s` });
      g.appendChild(sh);
      setTimeout(() => sh.remove(), 1600);
    }
  };

  const glassFracture = (x, y, size, seed, strength, dark = false) => {
    const random = seeded(seed);
    const point = (x, y) => `${x.toFixed(2)} ${y.toFixed(2)}`;
    const spokes = 5 + Math.floor(random() * 3);
    const joints = [];
    let roots = '', tips = '';
    for (let i = 0; i < spokes; i++) {
      const angle = (i + random() * .68) * Math.PI * 2 / spokes;
      const reach = size * (.45 + random() * .75);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const joint = [x + dx * reach * .35, y + dy * reach * .35];
      const bend = (random() - .5) * reach * .27;
      const middle = [x + dx * reach * .68 - dy * bend, y + dy * reach * .68 + dx * bend];
      joints.push(joint);
      roots += `M${point(x, y)}L${point(...joint)}L${point(...middle)}`;
      tips += `M${point(...middle)}l${point(dx * reach * .32, dy * reach * .32)}`;
      if (random() < .65) {
        const fork = angle + (i % 2 ? .62 : -.62);
        tips += `M${point(...joint)}l${point(Math.cos(fork) * reach * .4, Math.sin(fork) * reach * .4)}`;
      }
    }
    if (strength > 1) {
      joints.forEach(([jx, jy], index) => {
        if (random() < .38) return;
        const [nx, ny] = joints[(index + 1) % spokes];
        tips += `M${point(jx, jy)}L${point((jx + nx) * .46 + x * .08, (jy + ny) * .46 + y * .08)}L${point(nx, ny)}`;
      });
    }
    return `<g class="tw-fracture${dark ? ' tw-fracture-dark' : ''}" opacity="${.58 + .13 * strength}">
      <path class="tw-fracture-rim" d="${roots}" transform="translate(.18 .23)"/>
      <path class="tw-fracture-root" d="${roots}"/>
      <path class="tw-fracture-tip" d="${tips}"/>
      <circle cx="${x}" cy="${y}" r="${.35 + strength * .15}"/>
    </g>`;
  };
  const windshieldImpact = (poly, { x, y }, scale) => {
    const random = seeded(x * 7 + y * 13);
    const reach = Math.max(...poly.map(([px, py]) => Math.hypot(px - x, py - y)));
    const spokes = 32, turn = random() * Math.PI * 2;
    const angles = Array.from({ length: spokes }, (_, i) => turn + (i + random() * .72) * Math.PI * 2 / spokes);
    const at = (angle, r) => `${(x + Math.cos(angle) * r).toFixed(2)} ${(y + Math.sin(angle) * r).toFixed(2)}`;
    const core = clamp(scale * .12, .45, 3.2);
    let rays = '', rings = '';
    for (const angle of angles) {
      const end = reach * (.18 + random() ** 2 * .94);
      const bend = (random() - .5) * .19;
      rays += `M${at(angle, core * random())}L${at(angle, core * 1.3)}L${at(angle + bend, end * .47)}L${at(angle + bend * 1.65, end)}`;
    }
    for (const radius of [.52, .74, 1, 1.32, 1.75, 2.35, 3.2, 4.5, 6.1]) {
      const ring = angles.map(angle => at(angle, core * radius * (.86 + random() * .28)));
      ring.forEach((point, i) => {
        if (random() < (radius < 1.75 ? .94 : .68)) rings += `M${point}L${ring[(i + 1) % spokes]}`;
      });
    }
    return `<g class="tw-windshield-impact">
      <circle class="tw-windshield-core" cx="${x}" cy="${y}" r="${core * 1.55}"/>
      <path class="tw-windshield-rim" d="${rays}" transform="translate(.13 .16)"/>
      <path class="tw-windshield-rays" d="${rays}"/>
      <path class="tw-windshield-rings" d="${rings}"/>
    </g>`;
  };
  const rectPane = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const circlePane = (x, y, r) => Array.from({ length: 24 }, (_, i) => {
    const angle = i * Math.PI / 12;
    return [x + r * Math.cos(angle), y + r * Math.sin(angle)];
  });
  const glassPoints = (poly) => poly.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
  // Nearby strikes deepen an existing impact instead of stacking identical
  // spiderwebs. Keep the first impact as its anchor so growth stays coherent.
  const impactGroups = (points, radius) => {
    const groups = [];
    for (const [x, y] of points) {
      const hit = groups.find(p => Math.hypot(p.x - x, p.y - y) < radius);
      if (hit) hit.count++;
      else groups.push({ x, y, count: 1 });
    }
    return groups;
  };
  const paneScale = (poly) => {
    const xs = poly.map(([x]) => x), ys = poly.map(([, y]) => y);
    return clamp(Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)), 3, 40);
  };
  const paneFractures = (points, scale, dark = false) => {
    const level = Math.min(3, Math.ceil(points.length / 2));
    return impactGroups(points, clamp(scale * .23, 1.4, 7)).map(({ x, y, count }, i) => {
      const size = scale * clamp(.18 + count * .18 + points.length * .045, .32, 1.24);
      return glassFracture(x, y, size, x * 3 + y * 5 + i, level, dark);
    }).join('');
  };
  // A cluster opens a hole at its anchor. The surrounding wedges share
  // the same serrated edge and can detach one at a time.
  const fracturePieces = (poly, center, scale) => {
    const random = seeded(center[0] * 11 + center[1] * 7);
    const reach = Math.max(...poly.map(([x, y]) => Math.hypot(x - center[0], y - center[1]))) * 2.5;
    const radius = scale * .39;
    const offset = random() * Math.PI * 2, count = 10;
    const polar = (a, r) => [center[0] + Math.cos(a) * r, center[1] + Math.sin(a) * r];
    const tornEdge = (angle) => {
      const shape = 1 + .28 * Math.cos(angle - offset) + .19 * Math.sin(angle * 3 + offset);
      return polar(angle, radius * shape * (.85 + random() * .30));
    };
    const edges = Array.from({ length: count }, (_, i) => {
      const angle = offset + Math.PI * 2 * (i + random() * .32) / count;
      return { angle, inner: tornEdge(angle), outer: polar(angle, reach) };
    });
    const xs = poly.map(([x]) => x), ys = poly.map(([, y]) => y);
    const limits = [[0, Math.min(...xs), 1], [0, Math.max(...xs), -1],
      [1, Math.min(...ys), 1], [1, Math.max(...ys), -1]];
    const chunks = edges.map((edge, i) => {
      const next = edges[(i + 1) % count];
      const end = i === count - 1 ? next.angle + Math.PI * 2 : next.angle;
      const inner = [edge.inner, ...[.12, .24, .36, .48, .61, .74, .86].map(t => tornEdge(edge.angle + (end - edge.angle) * t)), next.inner];
      // Clip overshooting rays once so the texture and cutout mask never
      // need a backing surface larger than the pane.
      const wedge = limits.reduce((p, [axis, edge, sign]) => cutPane(p, axis, edge, sign),
        [...inner, next.outer, edge.outer]);
      return { inner, poly: wedge, gone: false };
    });
    return { chunks, opening: chunks.flatMap(chunk => chunk.inner.slice(0, -1)) };
  };
  const paintBreak = (pane) => {
    const polygons = [pane.opening, ...pane.chunks.filter(chunk => chunk.gone).map(chunk => chunk.poly)];
    if (pane.holes) {
      pane.cutout ??= NSel('g', { 'clip-path': `url(#${pane.id})`, class: 'tw-pane-cutout' });
      if (!pane.cutout.parentNode) pane.holes.append(pane.cutout);
      pane.cutout.replaceChildren(...polygons.map(poly => NSel('polygon', { points: glassPoints(poly), fill: '#000' })));
    }
    for (const { sticker, x, y } of pane.stickers) {
      if (polygons.some(poly => inPoly(x, y, poly))) sticker.classList.add('is-detached');
    }
    const hole = pane.holes ? '' : polygons.map(poly => `<polygon class="tw-pane-opening" points="${glassPoints(poly)}"/>`).join('');
    const remaining = pane.chunks.filter(chunk => !chunk.gone && chunk.poly.length >= 3);
    // Keep the grain continuous across the surviving glass. Painting it once
    // per pane also avoids allocating a separate pattern surface for every shard.
    const path = remaining.map(chunk => `M${glassPoints(chunk.poly)}Z`).join('');
    const rim = remaining.map(chunk => `M${glassPoints(chunk.inner)}`).join('');
    pane.marks.innerHTML = hole + (remaining.length ? `<g class="tw-glass-chunks">
      <path class="tw-glass-body" d="${path}"/>
      <path fill="url(#twGlassGrain)" d="${path}"/>
      <path class="tw-glass-rim" d="${rim}"/>
    </g>` : '');
  };
  let paneDamage = new WeakMap(), nextPane = 0, paneHits = 0;
  const strikePane = (root, key, poly, q, options = {}) => {
    const {
      dark = false, threshold = 4, countAcrossPane = false, windshield = false,
      holes = null, clearOnBreak = false, debris = root, ground = Math.max(...poly.map(([, y]) => y)) + 12
    } = options;
    let panes = paneDamage.get(root);
    if (!panes) { panes = new Map(); paneDamage.set(root, panes); }
    let pane = panes.get(key);
    if (!pane) {
      const id = `twImpactPane-${++nextPane}`;
      const layer = NSel('g', { class: 'tw-pane-damage tw-nohit', 'aria-hidden': 'true' });
      const clip = NSel('clipPath', { id });
      clip.append(NSel('polygon', { points: glassPoints(poly) }));
      const marks = NSel('g', { 'clip-path': `url(#${id})` });
      layer.append(clip, marks);
      root.append(layer);
      const attached = holes ? stickers
        .filter(sticker => sticker.dataset.glassSticker === holes.id)
        .map(sticker => ({
          sticker,
          x: sticker.x.baseVal.value + sticker.width.baseVal.value / 2,
          y: sticker.y.baseVal.value + sticker.height.baseVal.value / 2
        }))
        .filter(({ x, y }) => inPoly(x, y, poly)) : [];
      pane = { id, marks, points: [], scale: paneScale(poly), holes, stickers: attached };
      panes.set(key, pane);
    }
    if (windshield) {
      if (pane.points.length) return 'ignored';
      pane.points.push([q.x, q.y]);
      paneHits++;
      pane.marks.innerHTML = windshieldImpact(poly, q, pane.scale);
      return 'laminated';
    }
    if (pane.chunks) {
      const chunk = pane.chunks.find(piece => inPoly(q.x, q.y, piece.poly));
      if (!chunk || chunk.gone) return 'hole';
      chunk.gone = true;
      paintBreak(pane);
      fallShards(debris, rectPane(q.x - 1.9, q.y - 1, 3.8, 2), ground);
      return 'chunk';
    }

    pane.points.push([q.x, q.y]);
    if (pane.points.length > 64) pane.points.shift();
    const radius = clamp(pane.scale * .23, 1.4, 7);
    const impact = threshold === 1 || (countAcrossPane && pane.points.length >= threshold)
      ? q : impactGroups(pane.points, radius).find(group => threshold && group.count >= threshold);
    paneHits++;
    if (impact) {
      Object.assign(pane, clearOnBreak ? { chunks: [], opening: poly } : fracturePieces(poly, [impact.x, impact.y], pane.scale));
      paintBreak(pane);
      fallShards(debris, rectPane(impact.x - 2.8, impact.y - 1, 5.6, 2), ground);
      return 'break';
    }
    pane.marks.innerHTML = paneFractures(pane.points.slice(-30), pane.scale, dark);
    return 'crack';
  };
  const spritePanes = (image, regions, sourceWidth = 1, sourceHeight = 1) => {
    const x = +image.getAttribute('x'), y = +image.getAttribute('y');
    const sx = +image.getAttribute('width') / sourceWidth, sy = +image.getAttribute('height') / sourceHeight;
    return regions.map(poly => poly.map(([px, py]) => [x + px * sx, y + py * sy]));
  };
  const shapePane = (shape) => {
    if (shape.dataset.pane) return shape.dataset.pane.split(' ').map(pair => pair.split(',').map(Number));
    if (shape.localName === 'circle') return circlePane(shape.cx.baseVal.value, shape.cy.baseVal.value, shape.r.baseVal.value);
    const [x, y, w, h, rx] = ['x', 'y', 'width', 'height', 'rx'].map(name => +shape.getAttribute(name));
    if (!rx) return rectPane(x, y, w, h);
    const r = Math.min(rx, w / 2, h / 2);
    return [[x + w - r, y + r], [x + w - r, y + h - r], [x + r, y + h - r], [x + r, y + r]].flatMap(([cx, cy], corner) =>
      Array.from({ length: 5 }, (_, i) => {
        const angle = (corner - 1 + i / 4) * Math.PI / 2;
        return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
      })
    );
  };
  const cutPane = (poly, axis, edge, sign) => poly.flatMap((point, i) => {
    const prev = poly[(i + poly.length - 1) % poly.length];
    const inside = sign * (point[axis] - edge) >= 0;
    const prevInside = sign * (prev[axis] - edge) >= 0;
    if (inside === prevInside) return inside ? [point] : [];
    const t = (edge - prev[axis]) / (point[axis] - prev[axis]);
    const crossing = prev.map((v, j) => v + (point[j] - v) * t);
    return inside ? [crossing, point] : [crossing];
  });
  const glassAt = (hot, e) => {
    const shapes = $$('[data-fracture-pane]', hot).reverse();
    for (const [index, shape] of shapes.entries()) {
      const q = localPt(shape, e);
      let poly = shapePane(shape), key = String(index);
      if (!inPoly(q.x, q.y, poly)) continue;
      if (shape.dataset.paneGrid) {
        for (const [axis, list] of shape.dataset.paneGrid.split(';').entries()) {
          const value = axis === 0 ? q.x : q.y;
          for (const edge of list.split(',').filter(Boolean).map(Number)) {
            const sign = value >= edge ? 1 : -1;
            key += sign === 1 ? '+' : '-';
            poly = cutPane(poly, axis, edge + sign * .65, sign);
          }
        }
        if (!inPoly(q.x, q.y, poly)) return null;
      }
      return { shape, key, poly, q };
    }
    return null;
  };
  // The Civic
  const civHot = hotOf('p-civic'), civG = $('.tw-civ-dmg', civHot), winG = $$('.tw-civ-win', civHot), bumpF = $('.tw-bump-f', civHot), bumpR = $('.tw-bump-r', civHot);
  const drawCivic = () => {
    const c = dmg.civ;
    bumpF.classList.toggle('off', !!c.fb);
    bumpR.classList.toggle('off', !!c.rb);
  };
  const pokeCivic = (e) => {
    const q = localPt(civG, e), c = dmg.civ;
    const inB = (b) => q.x >= b.x && q.x <= b.x + b.w && q.y >= b.y && q.y <= b.y + b.h;
    if (!c.fb && inB(D.civic.fb)) c.fb = 1;
    else if (!c.rb && inB(D.civic.rb)) c.rb = 1;
    else {
      const i = D.civic.wins.findIndex((w) => inPoly(q.x, q.y, w));
      if (i >= 0) {
        strikePane(winG[i], i, D.civic.wins[i], q, { dark: true, threshold: 1, debris: civG, ground: D.civic.ground });
      } else return;
    }
    drawCivic(); save();
  };

  // The MacBook
  const macCr = $('.tw-mac-fractures', scene);
  const pokeMac = (e) => {
    if (dmg.mac >= 2) return;
    const q = localPt(macCr, e), pane = shapePane($('#twMacScr rect', scene));
    if (!inPoly(q.x, q.y, pane)) return;
    dmg.mac++;
    strikePane(macCr, 0, pane, q, { dark: true, threshold: 0 });
    drawMac(); save();
  };
  const drawMac = () => { tw.classList.toggle('mac-lcd', dmg.mac >= 1); tw.classList.toggle('mac-fire', dmg.mac >= 2); };

  // Only the opening in a broken display window exposes the car behind it.
  const toyHot = hotOf('toyota'), crG = $('.tw-cracks', toyHot), showcars = $$('.tw-showcar', toyHot);
  const showroomDoor = $('.tw-door-fractures', toyHot), showHoles = $('#twShowroomHoles', scene);
  const displayPanes = D.showroom.map(([x, y, w, h]) => rectPane(x + .55, y + .55, w - 1.1, h - 1.1));
  const showroomDoors = [rectPane(760, 426, 15, 56), rectPane(777, 426, 15, 56)];
  const showroomPanes = [
    ...displayPanes.map((poly, key) => ({ root: crG, key, poly })),
    ...showroomDoors.map((poly, key) => ({ root: showroomDoor, key, poly }))
  ];
  let policeT = 0;
  const scare = (on) => { bots.rfa.scared = on; bots.rfa.el.classList.toggle('scared', on); };
  const drawShowroom = () => {
    tw.classList.toggle('glass-broke', !!dmg.toy);
    tw.classList.toggle('alarm', !!dmg.toy);
    scare(!!dmg.toy);
    showcars.forEach(g => {
      const on = !!dmg.cars[g.dataset.car];
      g.classList.toggle('hit', on);
      g.classList.toggle('alarm', on);
    });
  };
  const pokeShowroom = (e) => {
    const q = localPt(crG, e);
    const pane = showroomPanes.find(({ poly }) => inPoly(q.x, q.y, poly));
    if (!pane) return;
    const result = strikePane(pane.root, pane.key, pane.poly, q, {
      threshold: 3, countAcrossPane: true, holes: showHoles, debris: crG.parentNode, ground: 486
    });
    if (result === 'break' && !dmg.toy) {
      dmg.toy = 1;
      policeT = setTimeout(() => { dmg.police = 1; tw.classList.add('police'); }, 9000);
    } else if (result === 'hole' && pane.root === crG) {
      const car = showcars.find(g => inPoly(q.x, q.y, shapePane($('.tw-carimg', g))));
      if (car) {
        const root = $('.tw-car-fractures', car), poly = shapePane(root);
        if (inPoly(q.x, q.y, poly) && strikePane(root, 0, poly, q, { windshield: true }) === 'ignored') return;
        dmg.cars[car.dataset.car] = 1;
      }
    }
    drawShowroom(); save();
  };

  // The cars on the truck: each one hit sets off its own alarm.
  const jmHot = hotOf('jm'), tcG = $('.tw-tcars', jmHot);
  const truckPanes = D.truck.glass.flatMap(({ car, lamps, panes }) =>
    spritePanes($('.tw-truckimg', jmHot), panes).map((poly, i) => ({
      car, lamps, key: `${car}:${i}`, poly
    }))
  );
  const pokeTruck = (e) => {
    const T = D.truck, q = localPt(tcG, e);
    const pane = truckPanes.find(({ poly }) => inPoly(q.x, q.y, poly));
    if (!pane) return;
    const i = pane.car;
    strikePane(tcG, pane.key, pane.poly, q, { dark: true, threshold: 1, ground: T.y + T.h });
    const n = dmg.tcars[i] || 0;
    if (n < 6) dmg.tcars[i] = n + 1;
    if (n === 0 && pane.lamps) {
      const P = (u, v) => [(T.x + u * T.w).toFixed(1), (T.y + v * T.h).toFixed(1)];
      const hd = P(...pane.lamps[0]), tl = P(...pane.lamps[1]);
      const beamEnd = +hd[0] + (+hd[0] < +tl[0] ? -34 : 34);
      add(tcG, `<g class="tw-tc-al"><g class="tw-tc-w"><circle cx="${hd[0]}" cy="${hd[1]}" r="12" fill="url(#twLedBulb)"/><circle cx="${hd[0]}" cy="${hd[1]}" r="1.6" class="tw-proj"/><polygon points="${hd[0]},${(+hd[1] - 2).toFixed(1)} ${hd[0]},${(+hd[1] + 2).toFixed(1)} ${beamEnd.toFixed(1)},${(+hd[1] + 10).toFixed(1)} ${beamEnd.toFixed(1)},${(+hd[1] - 6).toFixed(1)}" fill="url(#twLed)" opacity=".75"/></g><g class="tw-tc-a"><circle cx="${hd[0]}" cy="${hd[1]}" r="10" fill="url(#twHaz)"/><circle cx="${tl[0]}" cy="${tl[1]}" r="10" fill="url(#twHaz)"/><circle cx="${hd[0]}" cy="${hd[1]}" r="1.6" fill="#ffd27a"/><circle cx="${tl[0]}" cy="${tl[1]}" r="1.6" fill="#ffd27a"/></g><g class="tw-tc-r"><circle cx="${tl[0]}" cy="${tl[1]}" r="10" fill="url(#twTail)"/></g></g>`);
    }
    save();
  };

  // The HawkEye's screen
  const hkHot = hotOf('hunter'), hkG = $('.tw-hk-lcd', hkHot), hkCr = $('.tw-hk-cr', hkHot);
  const inkAt = (root, q, r) => add(root, `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${r.toFixed(2)}" class="tw-lcd-ink"/>`);
  const screenPane = (id) => shapePane($(`#${id} rect`, scene));
  const hkPane = screenPane('twHkScr');
  const pokeHunter = (e) => {
    const q = localPt(hkG, e);
    if (!inPoly(q.x, q.y, hkPane) || dmg.hk >= 4) return;
    dmg.hk++;
    inkAt(hkCr, q, .7 + dmg.hk * .25);
    strikePane(hkCr, 0, hkPane, q, { dark: true, threshold: 0 });
    hkHot.classList.add('lcd' + dmg.hk);
    save();
  };

  // BetAI: the living room window, then the TV behind it
  const betHot = hotOf('p-betai'), bwG = $('.tw-bwcr', betHot), tvCr = $('.tw-tvlcd-cr', betHot);
  const WIN = rectPane(3414, 404, 48, 36);
  const tvPane = screenPane('twTvScr');
  const betHoles = $('#twBetHoles', scene);
  const pokeBet = (e) => {
    const q = localPt(bwG, e);
    if (!inPoly(q.x, q.y, WIN)) return;
    const left = q.x < 3438, x = left ? 3414 : 3438;
    const result = strikePane(bwG, +left, rectPane(x, 404, 24, 36), q, { threshold: 6, holes: betHoles, ground: 486 });
    if (result === 'break') houseAlarm();
    if (result === 'hole' && dmg.tv < 4 && inPoly(q.x, q.y, tvPane)) {
      dmg.tv++;
      inkAt(tvCr, q, .6 + dmg.tv * .25);
      strikePane(tvCr, 0, tvPane, q, { dark: true, threshold: 0 });
      betHot.classList.add('tv' + dmg.tv);
    }
    save();
  };

  // The house: its windows give way after a few hits, the door after a few
  // more; either sets off its alarm (the ADT sign, then the police).
  const HOME_STOPS = new Set(['p-betai', 'p-avl', 'p-gatorgoods', 'p-sommiscript']);
  const hwins = $$('.tw-hwin', scene), hdoor = $('.tw-hdoor', scene);
  let homeT = 0;
  function houseAlarm() {
    if (dmg.home) return;
    dmg.home = 1;
    tw.classList.add('home-alarm');
    clearTimeout(homeT);
    homeT = setTimeout(() => tw.classList.add('police-home'), 6000);
  }
  const doorGlass = (side) => {
    const halfArc = Array.from({ length: 13 }, (_, i) => {
      const angle = -Math.PI / 2 + side * i * Math.PI / 24;
      return [3509 + 9 * Math.cos(angle), 445 + 9 * Math.sin(angle)];
    });
    return [...halfArc, [3509 + 9 * side, 447], [3509, 447]];
  };
  const doorPanes = [doorGlass(-1), doorGlass(1)];
  const pokeHouse = (el, e) => {
    const g = $('.tw-hcr', el), q = localPt(g, e);
    if (el === hdoor) {
      const i = doorPanes.findIndex(poly => inPoly(q.x, q.y, poly));
      if (i >= 0) {
        if (strikePane(g, i, doorPanes[i], q, { ground: 486 }) === 'break') houseAlarm();
      } else if (dmg.hdoor < 8) {
        dmg.hdoor++;
        if (dmg.hdoor === 8) { el.classList.add('open'); houseAlarm(); }
      }
    } else {
      const full = shapePane($('.tw-homewin', el));
      if (!inPoly(q.x, q.y, full)) return;
      const glass = $('.tw-homewin', el);
      const crossX = +glass.getAttribute('x') + 12, crossY = +glass.getAttribute('y') + 14;
      const col = +(q.x >= crossX), row = +(q.y >= crossY);
      const vertical = col ? 1 : -1, horizontal = row ? 1 : -1;
      const pane = cutPane(cutPane(full, 0, crossX + vertical * .55, vertical), 1, crossY + horizontal * .55, horizontal);
      if (!inPoly(q.x, q.y, pane)) return;
      const result = strikePane(g, row * 2 + col, pane, q, { threshold: 6, ground: 486 });
      if (result === 'break') houseAlarm();
    }
    save();
  };
  [...hwins, hdoor].forEach((el) => el && el.addEventListener('click', (e) => {
    if (dragged || keepsake || (cur && !HOME_STOPS.has(cur))) return;
    e.stopPropagation();
    pokeHouse(el, e);
  }));
  const attic = $('.tw-attic-glass', scene);
  attic.addEventListener('click', (e) => {
    if (dragged || keepsake || (cur && !HOME_STOPS.has(cur))) return;
    e.stopPropagation();
    strikePane(attic.parentNode, 'attic', shapePane(attic), localPt(attic, e));
    save();
  });

  // Malachowsky Hall: each window cracks, then gives way (the glass gone,
  // the rooms behind it plain to see).
  const hallCr = $('.tw-hall-cr', scene), hallHoles = $('.tw-hall-holes', scene);
  const pokeHall = (e) => {
    const q = localPt(hallCr, e), i = D.hall.polys.findIndex((p) => inPoly(q.x, q.y, p));
    if (i < 0) return;
    const result = strikePane(hallCr, i, D.hall.polys[i], q, { threshold: 3, holes: hallHoles, ground: D.hall.ground });
    if (result === 'break') $('.tw-hall-gl', scene).setAttribute('mask', 'url(#twHallMask)');
    save();
  };

  const pokeAny = (id, e) => {
    const h = hotOf(id); if (!h) return;
    // the welcome sign is solid wood: nothing to crack
    if (e.target.closest && e.target.closest('.tw-woodsign')) return;
    // bushes and trees don't dent: clicking one just steps back out
    if (e.target.closest && e.target.closest('.tw-leaf, .tw-leaf2, .tw-canopy')) { close(); return; }
    const glass = glassAt(h, e);
    if (glass) {
      const { shape, key, poly, q } = glass;
      const layer = shape.dataset.fractureLayer;
      const root = layer ? $(`[data-glass-layer="${layer}"]`, shape.parentNode) : shape.parentNode;
      const { paneHoles, paneThreshold, paneClear, fracturePane } = shape.dataset;
      const dark = fracturePane === 'dark', clearOnBreak = paneClear !== undefined;
      const welcomeGlass = id === 'vc';
      strikePane(root, key, poly, q, {
        dark, threshold: dark ? 0 : +(paneThreshold ?? (welcomeGlass ? 3 : 4)),
        holes: paneHoles ? document.getElementById(paneHoles) : null,
        clearOnBreak, countAcrossPane: clearOnBreak || welcomeGlass
      });
      save();
      return;
    }

  };

  // The hard drive: a tap leaves a spot and sets the platter spinning; press
  // and hold and the head scores a ring all the way round as it spins.
  const hddRot = $('.tw-hdd-rot', scene), hddRings = $('.tw-hdd-rings', scene);
  let hddHold = 0, hddRing = null, hddHeld = false;
  const pokeDrive = (e) => {
    if (hddHeld) { hddHeld = false; return; }
    const n = hits['p-drive'] || 0;
    if (n >= 3) { pokeAny('p-drive', e); return; }
    hits['p-drive'] = n + 1;
    hddRot.classList.add('spin');
    const [cx, cy, R] = hddRot.dataset.c.split(',').map(Number), a = n * 2.1 + 0.8, d = R * (0.35 + n * 0.17);
    add(hddRings, `<circle cx="${(cx + Math.cos(a) * d).toFixed(2)}" cy="${(cy + Math.sin(a) * d).toFixed(2)}" r="${(0.4 + n * 0.12).toFixed(2)}" class="tw-hdd-spot"/>`);
    save(); refresh('p-drive');
  };
  if (hddRot) {
    const dh = hotOf('p-drive');
    dh.addEventListener('pointerdown', (e) => {
      if (cur !== 'p-drive' || e.button !== 0) return;
      clearTimeout(hddHold);
      hddHold = setTimeout(() => {
        const [cx, cy, R] = hddRot.dataset.c.split(',').map(Number), q = localPt(hddRot.parentNode, e);
        const rr = clamp(Math.hypot(q.x - cx, q.y - cy), R * 0.22, R * 0.96), C = 2 * Math.PI * rr;
        hddRot.classList.add('spin', 'fast');
        hddRing = NSel('circle', { cx, cy, r: rr.toFixed(2), class: 'tw-hdd-scratch', 'stroke-dasharray': C.toFixed(2), 'stroke-dashoffset': C.toFixed(2) });
        hddRings.appendChild(hddRing);
        hddHeld = true;
        const ring = hddRing, t0 = performance.now();
        const draw = (t) => { if (ring !== hddRing) return; const u = Math.min(1, (t - t0) / 1300); ring.setAttribute('stroke-dashoffset', (C * (1 - u)).toFixed(2)); if (u < 1) requestAnimationFrame(draw); };
        requestAnimationFrame(draw);
        hits['p-drive'] = Math.max(1, hits['p-drive'] || 0); save();
      }, 260);
    });
    const up = () => {
      clearTimeout(hddHold);
      if (hddRing) { hddRing = null; hddRot.classList.remove('fast'); refresh('p-drive'); }
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }

  function poke(id, e) {
    if (cur === 'adt' || id === 'adt' || keepsake) return;
    if (id === 'p-civic') pokeCivic(e);
    else if (id === 'p-macbook') pokeMac(e);
    else if (id === 'toyota') pokeShowroom(e);
    else if (id === 'p-drive') pokeDrive(e);
    else if (id === 'jm') pokeTruck(e);
    else if (id === 'hunter') pokeHunter(e);
    else if (id === 'p-betai') pokeBet(e);
    else if (id === 'edu') pokeHall(e);
    else pokeAny(id, e);
  }
  function repair() {
    dmg = fresh();
    paneDamage = new WeakMap(); paneHits = 0;
    stickers.forEach(sticker => sticker.classList.remove('is-detached'));
    $$('.tw-pane-damage, .tw-pane-cutout, .tw-fallshard', scene).forEach(layer => layer.remove());
    Object.keys(hits).forEach((k) => delete hits[k]);
    $$('.tw-dmg', scene).forEach((g) => g.remove());
    [tcG, hkCr, bwG, tvCr, hallCr, hallHoles, crG, showroomDoor, showHoles, betHoles].forEach((g) => { if (g) g.innerHTML = ''; });
    $('.tw-hall-gl', scene).removeAttribute('mask'); tw.classList.remove('hall-holed');
    $$('.tw-hcr', scene).forEach((g) => { g.innerHTML = ''; });
    hwins.forEach((w) => w.classList.remove('broke'));
    if (hdoor) hdoor.classList.remove('open');
    hkHot.classList.remove('lcd1', 'lcd2', 'lcd3', 'lcd4');
    betHot.classList.remove('bw-broke', 'tv1', 'tv2', 'tv3', 'tv4');
    Object.values(bots).forEach((b) => { b.dead = false; });
    if (hddRings) { hddRings.innerHTML = ''; hddRot.classList.remove('spin', 'fast'); }
    clearTimeout(policeT); clearTimeout(homeT);
    tw.classList.remove('glass-broke', 'alarm', 'police', 'shatter', 'home-alarm', 'police-home');
    drawCivic(); drawMac(); drawShowroom(); save();
    Object.keys(halos).forEach(refresh);
  }
  drawCivic(); drawMac(); drawShowroom();
  // Damage used to be kept between visits; it isn't any more.
  try { localStorage.removeItem('sommiville-damage'); } catch (e) {}
  save();

  tw._bots = bots;
  tw._weather = setWeather;
  tw._poke = (id, e) => poke(id, e);
})();
