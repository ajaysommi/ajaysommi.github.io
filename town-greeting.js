// Brush centre lines in writing order. Each entry starts with its advance;
// separate curves are places where the painter lifts the brush.
window.createTownGreeting = function (onRevealChoices) {
  const words = [['en', 'Howdy'], ['es', 'Hola'], ['fr', 'Salut'], ['de', 'Hallo'],
    ['hi', 'नमस्ते'], ['zh', '你好'], ['en', 'Greetings'], ['es', 'Saludos'],
    ['fr', 'Bonjour'], ['de', 'Guten Tag'], ['hi', 'नमस्कार'], ['zh', '您好']];
  const glyphs = {
    H: [37, 'M10 8 Q8 24 4 45', 'M35 6 Q31 22 29 44', 'M5 29 Q18 25 33 25'],
    G: [39, 'M35 13 C32 -1 10 8 6 29 C2 50 21 51 31 36 L33 27 Q26 27 21 29'],
    S: [32, 'M31 12 C28 0 7 8 9 19 C10 26 29 26 26 36 C23 49 6 49 3 40'],
    B: [36, 'M10 9 Q9 24 4 45', 'M6 11 C38 -3 43 21 13 26 C45 17 37 50 5 44'],
    T: [34, 'M3 11 Q18 6 37 9', 'M22 9 Q18 24 14 44'],
    a: [25, 'M21 25 C11 16 0 35 5 43 Q11 50 21 27 Q17 48 25 42'],
    d: [27, 'M21 26 C11 17 0 36 5 43 Q13 50 21 28 L27 6 Q22 26 20 39 Q19 47 27 42'],
    e: [23, 'M4 35 C28 33 22 17 12 23 C0 31 3 55 23 39'],
    g: [26, 'M21 25 C9 17 -1 38 6 44 Q14 49 22 26 C19 44 18 63 8 62 C-1 61 6 51 24 42'],
    i: [12, 'M8 25 Q1 51 13 41', 'M11 14 L11.5 13'],
    j: [13, 'M10 25 C7 39 7 69 -4 59', 'M13 14 L13.5 13'],
    l: [14, 'M3 34 C18 18 18 1 13 6 C7 10 -3 56 14 40'],
    n: [28, 'M6 25 L3 44 C9 28 24 12 21 30 Q13 52 28 40'],
    o: [25, 'M19 24 C9 18 0 34 5 42 C12 52 27 34 19 24 Q17 29 25 30'],
    r: [19, 'M6 24 L3 44 Q11 18 19 24'],
    s: [21, 'M21 25 C17 17 3 25 8 31 L15 36 C24 44 6 49 3 41'],
    t: [17, 'M13 14 Q-2 57 17 40', 'M3 28 Q11 26 19 26'],
    u: [28, 'M8 24 C-3 53 12 50 23 25 Q15 53 29 40'],
    w: [37, 'M6 24 Q-1 62 19 26 Q15 58 33 31 Q36 26 33 23'],
    y: [27, 'M8 24 C-3 54 14 48 23 25 C19 42 17 68 6 60 Q0 54 25 42'],
    ' ': [16],
    '你': [49, 'M15 8 Q11 18 3 26', 'M11 20 L10 46', 'M29 8 Q26 16 20 22', 'M26 16 L44 15 L40 22', 'M33 22 L32 44 Q31 48 26 42', 'M23 28 L17 39', 'M39 28 L45 38'],
    '好': [50, 'M14 8 Q12 20 6 31 Q15 33 23 41', 'M3 21 L23 19 Q20 38 4 46', 'M28 13 L44 12 L35 22', 'M35 22 Q39 53 29 43', 'M25 29 L47 26'],
    '您': [49, 'M15 5 L4 18', 'M11 13 L10 29', 'M27 5 L20 16', 'M25 11 L43 10 L40 15', 'M32 15 L31 28 L27 26', 'M23 19 L18 26', 'M38 18 L44 25', 'M9 34 L5 42', 'M16 32 Q12 49 36 43 L38 39', 'M24 31 L29 36', 'M39 31 L45 37']
  };
  const box = document.createElement('span');
  box.className = 'lang-greet';
  box.setAttribute('aria-hidden', 'true');
  box.setAttribute('data-i18n-skip', '');
  const canvas = document.createElement('canvas');
  box.append(canvas);
  const output = canvas.getContext('2d');
  if (output) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 64;
    const paper = tile.getContext('2d', { willReadFrequently: true });
    const grain = paper.createImageData(64, 64);
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const weave = (x + 2 * y) % 4 === 0 ? 35 : 0;
        grain.data[(y * 64 + x) * 4 + 3] = 250 - weave - Math.random() * 44;
      }
    }
    paper.putImageData(grain, 0, 0);
    canvas.style.maskImage = 'url(' + tile.toDataURL() + ')';
  }
  let frame, timer, index = 0;
  const height = 78;
  // Flatten the M/L/Q/C brush paths once. Repeated getPointAtLength calls
  // made the browser walk the same curve hundreds of times per word.
  const pathsByShape = new Map();
  function sample(d) {
    if (pathsByShape.has(d)) return pathsByShape.get(d);
    const tokens = d.match(/[MLQC]|-?(?:\d*\.)?\d+(?:e[+-]?\d+)?/g);
    let i = 0, length = 0;
    const point = () => [+tokens[i++], +tokens[i++]];
    const points = [];
    function add(x, y) {
      const last = points.at(-1);
      if (last) length += Math.hypot(x - last.x, y - last.y);
      points.push({ x, y, length });
    }
    while (i < tokens.length) {
      const cmd = tokens[i++];
      if (cmd === 'M' || cmd === 'L') { add(...point()); continue; }
      const { x, y } = points.at(-1);
      const [ax, ay] = point(), [bx, by] = point();
      const cubic = cmd === 'C';
      const [cx, cy] = cubic ? point() : [bx, by];
      for (let k = 1; k <= 24; k++) {
        const t = k / 24, u = 1 - t;
        if (cubic) add(u**3*x + 3*u*u*t*ax + 3*u*t*t*bx + t**3*cx,
                       u**3*y + 3*u*u*t*ay + 3*u*t*t*by + t**3*cy);
        else add(u*u*x + 2*u*t*ax + t*t*bx, u*u*y + 2*u*t*ay + t*t*by);
      }
    }
    const samples = [], steps = Math.max(1, Math.ceil(length / .75));
    let j = 1;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, distance = length * t;
      while (j < points.length - 1 && points[j].length < distance) j++;
      const a = points[j - 1], b = points[j];
      const f = (distance - a.length) / (b.length - a.length || 1);
      samples.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f,
        pressure: .52 + .48 * Math.sin(Math.PI * t) ** .6, t });
    }
    const shape = { length, samples };
    pathsByShape.set(d, shape);
    return shape;
  }
  function paint() {
    const [code, word] = words[index++ % words.length];
    if (!output) { box.textContent = word; onRevealChoices?.(); return; }
    const strokes = [];
    let width = 10, time = 0;
    function stroke(d, x, y) {
      const { length, samples } = sample(d);
      const duration = 21 + length * 1.18;
      for (const pt of samples) {
        strokes.push({ x: x + pt.x, y: y + pt.y, pressure: pt.pressure, at: time + duration * pt.t });
      }
      time += duration + 11;
    }
    const scale = Math.min(devicePixelRatio || 1, 4) * 1.16;
    let stencil;
    if (code === 'hi') {
      // Shape the entire word so vowel marks and conjuncts share their native positions.
      stencil = document.createElement('canvas');
      const font = '600 49px "Kohinoor Devanagari", "Noto Sans Devanagari", sans-serif';
      const ink = stencil.getContext('2d');
      ink.font = font;
      const bounds = ink.measureText(word);
      const inkWidth = bounds.actualBoundingBoxLeft + bounds.actualBoundingBoxRight;
      width = Math.ceil(inkWidth) + 10;
      const origin = (width + 10 - inkWidth) / 2 + bounds.actualBoundingBoxLeft;
      stencil.width = Math.ceil((width + 10) * scale); stencil.height = Math.ceil(height * scale);
      ink.scale(scale, scale);
      ink.font = font; ink.fillText(word, origin, 56);
      // Follow each written cluster through its bowl, stem, and headline.
      // The broad tip is clipped to the shaped ink, keeping the ligatures intact.
      const clusters = word === 'नमस्ते' ? ['न', 'म', 'स्ते'] : ['न', 'म', 'स्का', 'र'];
      let prefix = '', left = origin;
      for (const cluster of clusters) {
        prefix += cluster;
        const right = origin + ink.measureText(prefix).width;
        const span = right - left;
        for (let part = left; part < right - 1; part += 18) {
          const edge = Math.min(part + 18, right);
          stroke('M' + part + ' 21 Q' + (part + 8) + ' 37 ' + part + ' 49 Q' + edge + ' 62 ' + edge + ' 30', 0, 0);
        }
        stroke('M0 27 Q' + span / 2 + ' 25 ' + span + ' 26', left, 0);
        if (cluster.includes('े')) stroke('M' + (right - 18) + ' 7 Q' + right + ' 9 ' + right + ' 28', 0, 0);
        left = right;
      }
    } else {
      for (const [i, letter] of Array.from(word).entries()) {
        const [advance, ...paths] = glyphs[letter];
        for (const path of paths) stroke(path, width, 9 + Math.sin(i * 2.1) * .7);
        width += advance;
        time += 10;
      }
    }
    width += 10;
    canvas.width = Math.ceil(width * scale); canvas.height = Math.ceil(height * scale);
    canvas.style.width = width * 1.16 + 'px';
    canvas.style.height = height * 1.16 + 'px';
    const surface = stencil ? document.createElement('canvas') : canvas;
    if (stencil) { surface.width = canvas.width; surface.height = canvas.height; }
    const ctx = surface.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const style = getComputedStyle(box);
    const pigment = ctx.createLinearGradient(0, 0, width, height * .3);
    for (let i = 0; i < 3; i++) pigment.addColorStop(i / 2, style.getPropertyValue('--stroke-' + i).trim() || style.color);
    ctx.fillStyle = pigment;
    let next = 0, rubbed = 0;
    function dab(point) {
      const p = point.pressure;
      ctx.beginPath();
      ctx.ellipse(point.x, point.y, stencil ? 12 : 4.1 * p, stencil ? 10 : 2.25 * p, -.65, 0, Math.PI * 2);
      ctx.fill();
      if (!stencil) {
        ctx.globalAlpha = .32;
        ctx.fillRect(point.x + 3.4 * p, point.y - 2.45 * p, .75, .55);
        ctx.globalAlpha = 1;
      }
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduced';
    const start = performance.now();
    function draw(now) {
      const elapsed = still ? time : now - start;
      while (next < strokes.length && strokes[next].at <= elapsed) dab(strokes[next++]);
      if (stencil) {
        output.resetTransform();
        output.clearRect(0, 0, canvas.width, canvas.height);
        output.drawImage(stencil, 0, 0);
        output.globalCompositeOperation = 'source-in';
        output.drawImage(surface, 0, 0);
        output.setTransform(scale, 0, 0, scale, 0, 0);
        output.globalCompositeOperation = 'source-over';
      }
      // Give the choices time to brush in alongside the final letter.
      if (index === 1 && onRevealChoices && elapsed >= strokes[strokes.length - 1].at - 400) {
        onRevealChoices();
        onRevealChoices = null;
      }
      if (next < strokes.length) { frame = requestAnimationFrame(draw); return; }
      if (still) return;
      timer = setTimeout(() => {
        const begin = performance.now();
        // The cloth travels back across the lettering in overlapping diagonal passes.
        function rub(now) {
          const distance = Math.min(width + 34, (now - begin) * .19);
          output.globalCompositeOperation = 'destination-out';
          while (rubbed < distance) {
            const phase = rubbed * Math.PI / 12;
            const y = height * (.5 + .45 * Math.cos(phase));
            const x = width + 12 - rubbed + (height / 2 - y) * .15;
            output.beginPath(); output.ellipse(x, y, 17, 12, -.45, 0, Math.PI * 2);
            output.globalAlpha = .46; output.fill();
            rubbed += .55;
          }
          output.globalAlpha = 1;
          if (distance < width + 34) frame = requestAnimationFrame(rub);
          else timer = setTimeout(paint, 180);
        }
        frame = requestAnimationFrame(rub);
      }, 1350);
    }
    frame = requestAnimationFrame(draw);
  }
  return { el: box, start(delay) { timer = setTimeout(paint, delay); },
    stop() { clearTimeout(timer); cancelAnimationFrame(frame); } };
};
