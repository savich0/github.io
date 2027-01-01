// The AI pages. Three small things, each optional to reading the page:
//   1. the opening picture: a page of words, and the exact conditions lifted off it
//   2. the quieter field of cells behind the headings of the inner pages
//   3. the worked example under "AI-native contracts"
const INK = '#0c0d10';
const still = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ease = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const tint = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join()})`;

// The same page every visit.
function dice(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** A canvas that keeps its size, sleeps off screen, and holds one frame for reduced motion. */
function stage(canvas, { layout, draw }) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, shown = false, frame = 0, last = 0, time = 0;
  const paint = () => { ctx.clearRect(0, 0, w, h); draw(ctx, w, h, still.matches ? 1e3 : time); };
  const tick = (now) => {
    frame = 0;
    time += Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    paint();
    wake();
  };
  const wake = () => { if (shown && !still.matches && !frame) frame = requestAnimationFrame(tick); };
  new ResizeObserver(() => {
    w = canvas.clientWidth; h = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * scale; canvas.height = h * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    layout?.(w, h);
    paint();
  }).observe(canvas);
  new IntersectionObserver(([e]) => { shown = e.isIntersecting; last = 0; wake(); }).observe(canvas);
  still.addEventListener('change', () => { paint(); wake(); });
}

// ---------- 1. Words, and the conditions above them ----------
function lattice(canvas) {
  const PAGE = { w: 8.5, h: 11 }, COLS = 9, ROWS = 12, PITCH = 0.84, SIZE = 0.5, LIFT = 5.4, LINES = 24;
  const roll = dice(41);
  const words = [];
  for (let l = 0; l < LINES; l++) {
    const end = l % 6 === 5 ? 3.5 + roll() * 2 : 7.55;
    for (let x = l % 6 === 0 ? 1.35 : 0.95; x < end - 0.25;) {
      const w = Math.min(0.28 + roll() * 0.85, end - x);
      words.push({ line: l, x: x + w / 2 - PAGE.w / 2, y: 1 + l * 0.385 - PAGE.h / 2, w, h: 0.15 });
      x += w + 0.16;
    }
  }
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = (c - (COLS - 1) / 2) * PITCH, y = (r - (ROWS - 1) / 2) * PITCH;
      const line = words.filter((w) => w.line === r * 2 + (c % 2));
      const from = line.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
      cells.push({ x, y, from, late: (r / ROWS) * 0.9 + roll() * 0.5, met: [0, 1, 2, 3].map(() => roll() < 0.62) });
    }
  }
  const WHITE = [[255, 255, 255], [226, 229, 234], [205, 209, 216]];
  const SIGNAL = [[18, 56, 255], [11, 36, 196], [8, 26, 150]];
  let at = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, unit = 40, cx = 0, cy = 0, wide = true;
  canvas.parentElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') at = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 };
  });

  stage(canvas, {
    layout(w, h) {
      wide = innerWidth > 860;
      unit = wide ? Math.min(w * 0.5 / 13.6, h / 13.4) : Math.min(w / 14.6, h / 13);
      cx = wide ? w * 0.735 : w / 2;
      cy = wide ? h * 0.635 : h * 0.66;
    },
    draw(ctx, w, h, time) {
      lean.x += (at.x - lean.x) * 0.05; lean.y += (at.y - lean.y) * 0.05;
      const yaw = 0.72 + lean.x * 0.3 + Math.sin(time * 0.16) * 0.05;
      const pitch = 0.56 - lean.y * 0.14;
      const [cy1, sy1, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      const P = (x, y, z) => [cx + (x * cy1 - y * sy1) * unit, cy + ((x * sy1 + y * cy1) * sp - z * cp) * unit];
      const face = (pts) => { ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1])); ctx.closePath(); };
      const slab = (x, y, hw, hh, z) => [P(x - hw, y - hh, z), P(x + hw, y - hh, z), P(x + hw, y + hh, z), P(x - hw, y + hh, z)];

      // The sheet of paper
      face(slab(0.35, 0.35, PAGE.w / 2, PAGE.h / 2, -0.25)); ctx.fillStyle = '#dfe2e7'; ctx.fill();
      face(slab(0, 0, PAGE.w / 2, PAGE.h / 2, 0)); ctx.fillStyle = '#fff'; ctx.fill();

      // The conditions rise one after another, then keep being tested, a row at a time
      const t = time - 0.7;
      const all = ease((t - 0.2) / 2.2);
      const up = (c) => ease((t - c.late) / 1.25);
      const ROUND = 7;
      const clock = Math.max(0, t - 2.4);
      const value = (c) => {
        const own = clock - (c.y / (ROWS * PITCH) + 0.5) * 2.6 - (c.x / (COLS * PITCH) + 0.5) * 0.5;
        if (own <= 0) return { v: 0, hot: 0 };
        const n = Math.floor(own / ROUND), part = own - n * ROUND;
        const before = n ? +c.met[(n - 1) % 4] : 0;
        return { v: mix(before, +c.met[n % 4], ease(part / 0.35)), hot: 1 - ease(part / 0.9) };
      };

      ctx.fillStyle = INK;
      const taken = new Map();
      for (const c of cells) taken.set(c.from, Math.max(taken.get(c.from) || 0, up(c)));
      for (const q of words) {
        face(slab(q.x, q.y, q.w / 2, q.h / 2, 0));
        ctx.globalAlpha = 1 - 0.72 * (taken.get(q) || 0);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // The frame the conditions are set in
      if (all > 0) {
        const fw = (COLS * PITCH) / 2 + 0.25, fh = (ROWS * PITCH) / 2 + 0.25;
        ctx.globalAlpha = all; ctx.lineWidth = 1; ctx.strokeStyle = 'rgb(12 13 16 / .45)';
        ctx.setLineDash([2, 5]);
        for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const a = P(x * PAGE.w / 2, y * PAGE.h / 2, 0), b = P(x * fw, y * fh, LIFT);
          ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(mix(a[0], b[0], all), mix(a[1], b[1], all)); ctx.stroke();
        }
        ctx.setLineDash([]);
        face(slab(0, 0, fw, fh, LIFT)); ctx.fillStyle = 'rgb(255 255 255 / .55)'; ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // While a condition is being tested, a line runs to the words it came from
      ctx.strokeStyle = 'rgb(18 56 255)'; ctx.lineWidth = 1;
      const state = cells.map(value);
      cells.forEach((c, i) => {
        if (state[i].hot <= 0.01 || (i * 7) % 3) return;
        ctx.globalAlpha = state[i].hot * 0.8;
        ctx.beginPath(); ctx.moveTo(...P(c.from.x, c.from.y, 0)); ctx.lineTo(...P(c.x, c.y, LIFT)); ctx.stroke();
      });
      ctx.globalAlpha = 1;

      cells.forEach((c, i) => {
        const k = up(c);
        if (k <= 0) return;
        const { v } = state[i];
        const x = mix(c.from.x, c.x, k), y = mix(c.from.y, c.y, k), z = LIFT * k;
        const hw = mix(c.from.w, SIZE, k) / 2, hh = mix(c.from.h, SIZE, k) / 2;
        const top = z + mix(0.1, 0.46, v) * k;
        const shade = (n) => (k < 1 ? tint([12, 13, 16], WHITE[n], k) : tint(WHITE[n], SIGNAL[n], v));
        const a = slab(x, y, hw, hh, top), b = slab(x, y, hw, hh, z);
        ctx.strokeStyle = tint([120, 125, 134], SIGNAL[2], v); ctx.lineWidth = 0.75;
        face([a[1], a[2], b[2], b[1]]); ctx.fillStyle = shade(2); ctx.fill(); ctx.stroke();
        face([a[3], a[2], b[2], b[3]]); ctx.fillStyle = shade(1); ctx.fill(); ctx.stroke();
        face(a); ctx.fillStyle = shade(0); ctx.fill(); ctx.stroke();
      });

      // Two labels, set at the corners they name
      const size = Math.max(14, unit * 0.34);
      ctx.font = `500 ${size}px Geist, Arial, sans-serif`; ctx.fillStyle = INK; ctx.textBaseline = 'middle';
      const low = P(-PAGE.w / 2, PAGE.h / 2, 0);
      ctx.textAlign = 'left';
      ctx.fillText('The words', low[0] + unit * 0.3, low[1] + unit * (wide ? 1.5 : 2));
      ctx.globalAlpha = all;
      const high = P(PAGE.w / 2, -PAGE.h / 2, LIFT);
      ctx.textAlign = 'right';
      ctx.fillText('The conditions', high[0], high[1] - unit * (wide ? 1.5 : 2.9));
      ctx.globalAlpha = 1;
    },
  });
}

// ---------- 2. A field of cells ----------
function field(canvas) {
  const wave = (x, y, t) => Math.sin(x * 0.55 + t * 0.5) + Math.sin(y * 0.8 - t * 0.33 + x * 0.2) + Math.sin((x + y) * 0.31 + t * 0.21);
  let mouse = null;
  canvas.parentElement.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    if (e.pointerType === 'mouse') mouse = [e.clientX - r.left, e.clientY - r.top];
  });
  canvas.parentElement.addEventListener('pointerleave', () => { mouse = null; });
  stage(canvas, {
    draw(ctx, w, h, time) {
      const narrow = innerWidth <= 860;
      const step = narrow ? 27 : 44, size = step * 0.56;
      const left = narrow ? 0 : w * 0.6;
      const cols = Math.ceil((w - left) / step), rows = Math.ceil(h / step);
      for (let c = 0; c < cols; c++) {
        const edge = narrow ? 1 : clamp(c / (cols * 0.45));
        for (let r = 0; r < rows; r++) {
          const x = w - (cols - c) * step + (step - size) / 2, y = r * step + (step - size) / 2;
          const near = mouse ? clamp(1 - Math.hypot(mouse[0] - x - size / 2, mouse[1] - y - size / 2) / 130) * 2.4 : 0;
          const on = clamp((wave(c, r, time) + near - 0.55) * 3);
          ctx.globalAlpha = edge;
          ctx.strokeStyle = '#c3c7ce'; ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
          if (on > 0) {
            const s = size * on;
            ctx.fillStyle = '#1238ff';
            ctx.fillRect(x + (size - s) / 2, y + (size - s) / 2, s, s);
          }
        }
      }
      ctx.globalAlpha = 1;
    },
  });
}

// ---------- 3. The worked example ----------
function trial(box) {
  const PRICE = 12, ORDER = 400;
  const money = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`;
  const $ = (q) => box.querySelector(q);
  const inputs = { late: $('#t-late'), weight: $('#t-weight'), age: $('#t-age'), objects: $('#t-objects') };
  const list = (host, rows, make) => host.replaceChildren(...rows.map((row) => { const li = document.createElement('li'); li.append(...[make(row)].flat()); return li; }));
  const span = (text) => { const s = document.createElement('span'); s.textContent = text; return s; };

  function update() {
    const late = +inputs.late.value, lb = +inputs.weight.value, age = +inputs.age.value, objects = inputs.objects.checked;
    $('[data-out="late"]').textContent = late ? `${days(late)} late` : 'on time';
    $('[data-out="weight"]').textContent = `${lb} lb`;
    $('[data-out="age"]').textContent = days(age);

    const met = { a: late === 0, b: lb === ORDER, c: age <= 7, d: !objects };
    for (const li of box.querySelectorAll('[data-of]')) li.dataset.met = met[li.dataset.of] ? 'yes' : 'no';
    for (const s of box.querySelectorAll('[data-state]')) s.textContent = met[s.dataset.state] ? 'Met. ' : 'Not met. ';

    // What the plain words leave open, given the same facts
    const argue = [];
    if (late) argue.push(`Is ${days(late)} late still “promptly”?`);
    if (lb < ORDER) argue.push(`Does ${lb} pounds count as the delivery?`);
    if (age > 7) argue.push(`Is a roast ${days(age)} old in “good condition”?`);
    if (objects) argue.push('Is the objection in “good faith”?');
    argue.push(argue.length ? 'And when is a “reasonable time” up?' : 'Nothing to argue about yet, except when a “reasonable time” is up.');
    list($('.argue'), argue, (q) => q);

    // What the exact terms say
    const gross = lb * PRICE, off = gross * 0.02 * late, stale = age > 7 ? gross * 0.1 : 0;
    const ended = late > 10;
    const due = ended ? 0 : gross - off - stale;
    const rows = ended
      ? [['More than 10 days late', 'order ends'], ['Owed', money(0)]]
      : [[`${lb} lb × ${money(PRICE)}`, money(gross)],
        late && [`${days(late)} late, 2% a day`, `−${money(off)}`],
        stale && ['Roasted over 7 days before, 10%', `−${money(stale)}`],
        ['When', objects ? 'when the named person decides' : 'day 10, 5:00 p.m.']].filter(Boolean);
    $('.sum small').textContent = ended ? 'The order is over. Owed:' : objects ? 'Payment is held. Amount held:' : 'The buyer pays exactly:';
    $('[data-sum]').textContent = money(due);
    list($('.math'), rows, ([a, b]) => [span(a), span(b)]);
  }
  box.addEventListener('input', update);
  update();
}

const open = document.querySelector('[data-lattice]');
if (open) lattice(open);
document.querySelectorAll('[data-field]').forEach(field);
const box = document.querySelector('[data-trial]');
if (box) trial(box);
