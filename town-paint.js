// Print a new valley study on the opening paper each visit.
(() => {
  const paper = document.querySelector('.town-paint-paper');
  if (!matchMedia('(min-width: 720px) and (hover: hover) and (pointer: fine)').matches) return;
  const loader = paper?.parentElement;
  if (loader?.matches('.is-flying, .is-done')) return;
  const between = (a, b) => a + Math.random() * (b - a);
  const svg = (parent, tag, attributes) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    parent.append(node);
    return node;
  };
  const path = (parent, d, fill, opacity) => svg(parent, 'path', { d, fill, opacity });
  const coord = n => n.toFixed(2);
  const pigments = ['var(--paint-moss)', 'var(--paint-water)', 'var(--paint-clay)', 'var(--paint-ochre)'];
  if (Math.random() < 0.5) [pigments[0], pigments[1]] = [pigments[1], pigments[0]];
  const glaze = pigments[Math.random() < 0.5 ? 2 : 3];

  // A tile of cotton rag paper. Crossing threads have a lit and a shadowed
  // edge, interspersed with pulp and a few longer fibres. Draw it only once.
  const cloth = document.createElement('canvas');
  cloth.width = cloth.height = 192;
  const ctx = cloth.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    const grain = ctx.createImageData(192, 192);
    for (let i = 0; i < grain.data.length; i += 4) {
      const shade = Math.random() < .5 ? 48 : 247;
      grain.data[i] = shade;
      grain.data[i + 1] = shade - 4;
      grain.data[i + 2] = shade - 12;
      grain.data[i + 3] = between(0, 22);
    }
    ctx.putImageData(grain, 0, 0);
    for (let y = 0; y < 192; y += 3) {
      for (let x = 0; x < 192; x += 3) {
        const warp = (x + y) % 6 === 0;
        const start = between(-.5, .5), length = between(1.6, 3.4);
        ctx.fillStyle = 'rgba(87,72,52,.11)';
        ctx.fillRect(x + start, y, warp ? .7 : length, warp ? length : .7);
        ctx.fillStyle = 'rgba(255,243,216,.11)';
        ctx.fillRect(x + start + .7, y + .7, warp ? .7 : length, warp ? length : .7);
      }
    }
    for (let i = 0; i < 94; i++) {
      const x = between(0, 192), y = between(0, 192);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 2, y - 1, x + between(3, 9), y + between(-2, 1));
      ctx.lineWidth = between(.35, .8);
      ctx.strokeStyle = 'rgba(141,123,91,.17)';
      ctx.stroke();
    }
    const linen = `url("${cloth.toDataURL()}")`;
    loader?.style.setProperty('--paint-linen', linen);
    document.querySelector('.tw-stage')?.style.setProperty('--town-linen', linen);
  }

  if (!loader) return;

  // The slope is shared by all ink layers within a corner. Spacing varies
  // along the slope so the lowland, ridge and bank separate and meet again.
  //
  // Each corner is printed into a box of its own that fades and slides in,
  // and its contour lines are drawn out by a wipe that crosses them the way
  // they run. Both are plain movement and opacity of whole boxes, which the
  // compositor plays by itself: however busy the page is setting itself up
  // underneath, the print can't stutter. (Tracing each line along its own
  // length meant drawing the whole field again on every frame.)
  const flip = Math.random() < .5;
  const keyframes = [];
  // The field's own units: 1000 across, 700 down, stretched over the paper.
  const pct = (v, of) => (v / of * 100).toFixed(4) + '%';
  // A box over part of the field, holding a full-field layer that stays put.
  const pane = (parent, cls, [x0, y0, x1, y1]) => {
    const box = document.createElement('div');
    box.className = cls;
    Object.assign(box.style, { left: pct(x0, 1000), top: pct(y0, 700), width: pct(x1 - x0, 1000), height: pct(y1 - y0, 700) });
    parent.append(box);
    return box;
  };
  const fieldIn = (box, [x0, y0, x1, y1], cls = 'town-field-in') => {
    const inner = document.createElement('div');
    inner.className = cls;
    const w = x1 - x0, h = y1 - y0;
    Object.assign(inner.style, { left: pct(-x0, w), top: pct(-y0, h), width: pct(1000, w), height: pct(700, h) });
    box.append(inner);
    return inner;
  };
  const layer = (parent, transforms) => {
    let g = svg(parent, 'svg', { viewBox: '0 0 1000 700', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    for (const t of transforms) g = svg(g, 'g', { transform: t });
    return g;
  };
  function relief(n, corner, width, height, inks, delay) {
    // where a point of the corner's own drawing lands on the field
    const at = (x, y) => {
      let X = corner === 'ridge' ? 1000 - x : x;
      const Y = corner === 'ridge' ? y : 700 - y;
      if (flip) X = 1000 - X;
      return [X, Y];
    };
    const place = [flip ? 'translate(1000 0) scale(-1 1)' : 'translate(0 0)',
      corner === 'ridge' ? 'translate(1000 0) scale(-1 1)' : 'translate(0 700) scale(1 -1)'];
    const all = [Infinity, Infinity, -Infinity, -Infinity], lines = [...all];
    const grow = (b, [x, y], pad) => {
      const [X, Y] = at(x, y);
      b[0] = Math.min(b[0], X - pad); b[1] = Math.min(b[1], Y - pad);
      b[2] = Math.max(b[2], X + pad); b[3] = Math.max(b[3], Y + pad);
    };
    const bend = between(-.12, .12), phase = between(0, 2 * Math.PI);
    const drift = between(.09, .17);
    function shore(t, level) {
      const envelope = Math.sin(Math.PI * t);
      const x = width * (t + .10 * envelope * Math.sin(2 * Math.PI * t + phase));
      const y = height * (1 - t + envelope * (bend + drift * Math.sin(2 * Math.PI * t) + .045 * Math.sin(5 * Math.PI * t + phase)));
      return [level * x, level * y + (1 - level) * height * .16 * envelope * Math.sin(3 * Math.PI * t + phase)];
    }
    const pair = ([x, y]) => coord(x) + ' ' + coord(y);
    // (a curve through these points stays inside their bounds)
    function line(level, start = 0, end = 1, b = all) {
      const pts = Array.from({ length: 27 }, (_, i) => shore(start + (end - start) * i / 26, level));
      pts.forEach((p) => grow(b, p, 3));
      let d = 'M' + pair(pts[0]);
      for (let i = 1; i < pts.length - 1; i++) {
        const [x, y] = pts[i], next = pts[i + 1];
        d += 'Q' + pair(pts[i]) + ' ' + pair([(x + next[0]) / 2, (y + next[1]) / 2]);
      }
      return d + 'L' + pair(pts[pts.length - 1]);
    }
    const fills = [], rules = [], marks = [];
    function rule(level, start, end, ink, opacity, weight) {
      rules.push({ d: line(level, start, end, lines), fill: 'none', stroke: ink,
        opacity, 'stroke-width': weight, 'stroke-linecap': 'round' });
    }
    grow(all, [0, 0], 0);
    [1, .79, .57].forEach((level, i) => {
      fills.push({ d: line(level) + ' L0 0Z', fill: inks[i], opacity: [.38, .46, .47][i] });
      rule(level, .03, .96, inks[i], .50, .8);
    });
    // Short contours and a broken line of sunlit ink, like the marks on the
    // mountain faces and meadow in the scene. Leave clear paper between them.
    rule(1.045, .08, .54, inks[1], .38, .8);
    rule(1.045, .565, .71, inks[1], .32, .8);
    rule(.85, .25, .89, 'var(--paint-highlight)', .70, 1.3);
    rule(.61, .06, .41, 'var(--paint-highlight)', .64, .9);
    for (let i = 0; i < 65; i++) {
      const [x, y] = shore(between(.05, .95), between(.27, .97));
      grow(all, [x, y], 7);
      marks.push({ d: `M${coord(x)} ${coord(y)}q1.4 -.6 ${coord(between(1.6, 5))} -1.4`,
        stroke: i % 3 ? inks[2] : 'var(--paint-highlight)', opacity: between(.22, .53), fill: 'none',
        'stroke-width': between(.65, 1.45), 'stroke-linecap': 'round' });
    }
    for (const b of [all, lines]) b.splice(0, 4, Math.max(0, b[0]), Math.max(0, b[1]), Math.min(1000, b[2]), Math.min(700, b[3]));
    // The corner's box, with room for the slide it comes in on: (-13, -8)
    // in its own drawing's units.
    const [sx, sy] = at(-13, -8), [ox, oy] = at(0, 0), dx = sx - ox, dy = sy - oy;
    const reach = [all[0] - Math.max(0, dx), all[1] - Math.max(0, dy), all[2] - Math.min(0, dx), all[3] - Math.min(0, dy)];
    const box = pane(field, 'town-print', reach);
    const bw = reach[2] - reach[0], bh = reach[3] - reach[1];
    box.style.setProperty('--print', `town-print-${n}`);
    if (delay) box.style.setProperty('--print-delay', delay);
    keyframes.push(`@keyframes town-print-${n}{from{opacity:0;transform:translate(${pct(dx, bw)},${pct(dy, bh)})}to{opacity:1;transform:none}}`);
    const own = fieldIn(box, reach);
    const draw = (g, list) => list.forEach((a) => svg(g, 'path', a));
    draw(layer(own, place), fills);
    // The wipe runs the way the lines were drawn: from the edge of the
    // paper the corner sits on, outwards.
    const wipe = pane(own, 'town-trace', lines);
    const toRight = at(1, 0)[0] > at(0, 0)[0];
    const lw = lines[2] - lines[0];
    wipe.style.setProperty('--trace', `town-trace-${n}`);
    keyframes.push(`@keyframes town-trace-${n}{from{transform:translateX(${toRight ? '-100%' : '100%'})}to{transform:none}}`);
    const held = fieldIn(wipe, lines, 'town-field-in town-trace-in');
    held.style.setProperty('--trace', `town-trace-in-${n}`);
    keyframes.push(`@keyframes town-trace-in-${n}{from{transform:translateX(${toRight ? '' : '-'}${pct(lw, 1000)})}to{transform:none}}`);
    draw(layer(held, place), rules);
    draw(layer(own, place), marks);
  }
  // (the field arrives in the page as an empty svg; the print is a box of boxes)
  const field = document.createElement('div');
  field.className = 'town-paint-field';
  field.setAttribute('aria-hidden', 'true');
  paper.querySelector('.town-paint-field')?.replaceWith(field);
  relief(0, 'ridge', between(470, 700), between(210, 318), ['var(--paint-distance)', 'var(--paint-ridge)', 'var(--paint-water)']);
  relief(1, 'meadow', between(540, 750), between(215, 345), ['var(--paint-meadow)', 'var(--paint-wood)', 'var(--paint-moss)'], '120ms');
  const motion = document.createElement('style');
  motion.textContent = keyframes.join('\n');
  loader.append(motion);

  // Cut a small landscape into the A. Its hills and firs are deliberately
  // broad enough to read at the mark's final size. Leave the dot solid.
  const ridgeShift = between(-1.1, 1.1).toFixed(2);
  for (const [i, part] of [...loader.querySelectorAll('.m-load-mark .mk:not(.mk-dot)')].entries()) {
    const silhouette = part.firstElementChild;
    const defs = svg(part, 'defs', {});
    const clip = svg(defs, 'clipPath', { id: 'town-ink-' + i });
    clip.append(silhouette.cloneNode(true));
    const surface = svg(part, 'g', { 'clip-path': `url(#town-ink-${i})`, class: 'town-ink' });
    const print = svg(surface, 'g', { class: 'town-brush' });
    if (part.classList.contains('mk-a')) {
      const hills = svg(print, 'g', { transform: `translate(${ridgeShift} 0)` });
      path(hills, 'M6 8H48V46H6Z', 'var(--paint-distance)', .78);
      path(hills, 'M6 28L18 24 23 25 30 19 35 22 39 21 48 26V46H6Z', 'var(--paint-water)', 1);
      path(hills, 'M6 36Q15 35 22 30T34 27Q41 26 48 23V46H6Z', 'var(--paint-wood)', 1);
      path(hills, 'M6 42Q14 37 22 37T38 31L48 30V46H6Z', 'var(--paint-treeline)', 1);
      // Two uneven tiers and a short trunk, like the pines on the street.
      const fir = 'M0 0l-1.3 3.4 .7-.3-1.3 2.6 1.6-.4v1.1h.6V5.3l1.5.4-1.3-2.6 .7.3Z';
      for (const [x, y, scale] of [[16.6, 36, .72], [19.5, 32.8, 1.02], [22.4, 34.1, .64], [38.2, 26.7, .86]]) {
        svg(hills, 'path', { d: fir, fill: 'var(--paint-treeline)', transform: `translate(${x} ${y}) scale(${scale})` });
      }
      path(hills, 'M26 22.7L30 19l2.8 1.7-2.6-.7Z', 'var(--paint-highlight)', .75);
    } else if (part.classList.contains('mk-j')) {
      // A warm bank along the foot of the J, with two little grass tufts.
      path(print, 'M24 40Q31 44 37 43T47 39L54 38V52H24Z', '#bd5236', 1);
      svg(print, 'path', { d: 'M34 44.6l-.6-1.2m.6 1.2 .8-1.5m9.6-.6 .7-1.1', fill: 'none',
        stroke: 'var(--paint-highlight)', 'stroke-width': .38, 'stroke-linecap': 'round', opacity: .8 });
    } else {
      path(print, 'M42 34L47 31.5 49 32 54 28.6V38H42Z', 'var(--paint-water)', .60);
    }
  }

  // Match the straight wet stroke to the curved one at the instant it bends.
  const smile = loader.querySelector('.m-load-smile');
  const defs = svg(smile, 'defs', {});
  const gradient = svg(defs, 'linearGradient', { id: 'town-smile-ink', gradientUnits: 'userSpaceOnUse', x1: 0, x2: 152, y1: 0, y2: 0 });
  [pigments[0], pigments[1], glaze].forEach((color, i) => {
    svg(gradient, 'stop', { offset: i / 2, 'stop-color': color });
    loader.style.setProperty('--stroke-' + i, color);
  });
  loader.classList.add('town-painted');
})();
