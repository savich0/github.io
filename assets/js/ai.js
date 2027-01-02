// The AI pages. Three small things, each optional to reading the page:
//   1. the opening picture: a page of plain language, and the scripts under it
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

// ---------- 1. A contract, and the scripts under it ----------
// A page of plain language. Under some of its paragraphs hangs a tree of
// conditions. Each tree is worked through, root to tip, again and again.
function contract(canvas) {
  const PAGE = { w: 8.5, h: 11 }, LINES = 24, SIZE = 0.46, FIRST = -3.5, STEP = -1.75, CYCLE = 6.5;
  const roll = dice(41);
  const words = [];
  for (let l = 0; l < LINES; l++) {
    const part = Math.floor(l / 6), end = l % 6 === 5 ? 3.5 + roll() * 2 : 7.55;
    for (let x = l % 6 === 0 ? 1.35 : 0.95; x < end - 0.25;) {
      const w = Math.min(0.28 + roll() * 0.85, end - x);
      words.push({ part, x: x + w / 2 - PAGE.w / 2, y: 0.95 + l * 0.365 + part * 0.22 - PAGE.h / 2, w, h: 0.15 });
      x += w + 0.16;
    }
  }
  // Only some paragraphs have a script: the ones that need certainty.
  const SHAPE = [[2, 3, 2], [2, 1, 2], [1, 2]];
  const trees = [0, 3].map((part, n) => {
    const y = 0.95 + (part * 6 + 2.5) * 0.365 + part * 0.22 - PAGE.h / 2;
    const shape = n ? SHAPE : SHAPE.map((r) => [...r].reverse()).reverse();
    const tips = shape.flat().reduce((s, k) => s + k, 0);
    let at = 0;
    const node = (x, level, kids) => ({ x, y: y + (roll() - 0.5) * 0.9 * (level ? 1 : 0), z: FIRST + STEP * level, level, kids });
    const mid = (kids) => kids.reduce((s, k) => s + k.x, 0) / kids.length;
    const limbs = shape.map((row) => {
      const twigs = row.map((k) => {
        const ends = Array.from({ length: k }, () => node((at++ / (tips - 1) - 0.5) * 7.6, 3, []));
        return node(mid(ends), 2, ends);
      });
      return node(mid(twigs), 1, twigs);
    });
    const root = node(mid(limbs) * 0.5, 0, limbs);
    const all = [];
    const walk = (q, from) => { q.from = from; all.push(q); q.kids.forEach((k) => walk(k, q)); };
    walk(root, null);
    const routes = all.filter((q) => q.level === 3).map((q) => { const r = []; for (let k = q; k; k = k.from) r.unshift(k); return r; }).sort(() => roll() - 0.5);
    return { part, y, root, all, routes, wait: n * 3.1 };
  });
  const WHITE = [[255, 255, 255], [226, 229, 234], [205, 209, 216]];
  const SIGNAL = [[18, 56, 255], [11, 36, 196], [8, 26, 150]];
  const BLUE = 'rgb(18 56 255)';
  let at = { x: 0, y: 0 }, lean = { x: 0, y: 0 }, unit = 40, cx = 0, cy = 0, wide = true;
  canvas.parentElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') at = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 };
  });

  stage(canvas, {
    layout(w, h) {
      wide = innerWidth > 860;
      unit = wide ? Math.min(w * 0.5 / 13.6, h / 15) : Math.min(w / 14.6, h / 15);
      cx = wide ? w * 0.735 : w / 2;
      cy = h * 0.29;
    },
    draw(ctx, w, h, time) {
      lean.x += (at.x - lean.x) * 0.05; lean.y += (at.y - lean.y) * 0.05;
      const yaw = 0.7 + lean.x * 0.3 + Math.sin(time * 0.16) * 0.05;
      const pitch = 0.46 - lean.y * 0.12;
      const [ca, sa, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      const P = (x, y, z) => [cx + (x * ca - y * sa) * unit, cy + ((x * sa + y * ca) * sp - z * cp) * unit];
      const face = (pts) => { ctx.beginPath(); pts.forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](q[0], q[1])); ctx.closePath(); };
      const slab = (x, y, hw, hh, z) => [P(x - hw, y - hh, z), P(x + hw, y - hh, z), P(x + hw, y + hh, z), P(x - hw, y + hh, z)];
      const line = (from, to, k = 1) => { ctx.beginPath(); ctx.moveTo(...from); ctx.lineTo(mix(from[0], to[0], k), mix(from[1], to[1], k)); ctx.stroke(); };

      // How far each tree has grown, and where its current question has got to
      const t = time - 0.8;
      for (const tree of trees) {
        tree.grown = clamp((t - tree.wait * 0.22) / 2) * 4.4;
        const own = t - 2.3 - tree.wait;
        const n = Math.max(0, Math.floor(own / CYCLE)), part = own - n * CYCLE;
        tree.route = tree.routes[n % tree.routes.length];
        tree.reach = own < 0 ? 0 : clamp(part / 2.2) * 4;
        tree.lit = own < 0 ? 0 : 1 - ease((part - CYCLE + 0.7) / 0.6);
        tree.sure = ease((part - 2.2) / 0.4) * tree.lit;
        if (still.matches) Object.assign(tree, { route: tree.routes[0], reach: 4, lit: 1, sure: 1 });
      }
      const grow = (tree, q) => ease(tree.grown - q.level);
      const on = (tree, q) => (tree.route[q.level] === q ? ease((tree.reach - q.level) * 2) * tree.lit : 0);

      ctx.lineCap = 'round';
      for (const tree of trees) {
        for (const q of tree.all) {
          const k = grow(tree, q);
          if (!q.from || k <= 0) continue;
          const a = P(q.from.x, q.from.y, q.from.z), b = P(q.x, q.y, q.z + SIZE);
          ctx.strokeStyle = '#a9aeb7'; ctx.lineWidth = 1; line(a, b, k);
          const v = on(tree, q);
          if (v > 0) { ctx.globalAlpha = tree.lit; ctx.strokeStyle = BLUE; ctx.lineWidth = 2.5; line(a, b, v / tree.lit); ctx.globalAlpha = 1; }
        }
      }
      const blocks = trees.flatMap((tree) => tree.all.map((q) => ({ tree, q, d: (q.x * sa + q.y * ca) * cp + q.z * sp }))).sort((m, n) => m.d - n.d);
      for (const { tree, q } of blocks) {
        const k = grow(tree, q), v = on(tree, q);
        if (k <= 0) continue;
        const s = (SIZE * k) / 2;
        const top = slab(q.x, q.y, s, s, q.z + SIZE * k), low = slab(q.x, q.y, s, s, q.z);
        ctx.strokeStyle = tint([120, 125, 134], SIGNAL[2], v); ctx.lineWidth = 0.75;
        [[[top[1], top[2], low[2], low[1]], 2], [[top[3], top[2], low[2], low[3]], 1], [top, 0]].forEach(([pts, n]) => {
          face(pts); ctx.fillStyle = tint(WHITE[n], SIGNAL[n], v); ctx.fill(); ctx.stroke();
        });
      }

      // The page lies over them. Where it hides a stem, the stem is dashed, as on a drawing.
      const thick = slab(0, 0, PAGE.w / 2, PAGE.h / 2, -0.16), page = slab(0, 0, PAGE.w / 2, PAGE.h / 2, 0);
      face(thick); ctx.fillStyle = '#cfd3da'; ctx.fill();
      face([page[1], page[2], thick[2], thick[1]]); ctx.fill(); face([page[3], page[2], thick[2], thick[3]]); ctx.fill();
      face(page); ctx.fillStyle = '#fff'; ctx.fill();
      for (const tree of trees) {
        const k = ease(tree.grown * 1.5);
        face(slab(0, tree.y, 3.75, 1.2, 0)); ctx.fillStyle = `rgb(18 56 255 / ${(0.1 * k + 0.9 * tree.sure).toFixed(3)})`; ctx.fill();
      }
      for (const q of words) {
        const tree = trees.find((m) => m.part === q.part);
        face(slab(q.x, q.y, q.w / 2, q.h / 2, 0));
        ctx.fillStyle = tree ? tint([12, 13, 16], [255, 255, 255], tree.sure) : INK;
        ctx.fill();
      }
      for (const tree of trees) {
        const k = ease(tree.grown * 1.5), a = P(tree.root.x, tree.y, 0), b = P(tree.root.x, tree.root.y, FIRST + SIZE);
        ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5; ctx.setLineDash([2, 6]); ctx.globalAlpha = 0.75; line(a, b, k);
        ctx.setLineDash([]); ctx.globalAlpha = 1;
      }

      ctx.font = `500 ${Math.max(14, unit * 0.33)}px Geist, Arial, sans-serif`; ctx.fillStyle = INK; ctx.textBaseline = 'middle';
      ctx.textAlign = 'right';
      ctx.fillText('Plain language', Math.min(w - 14, page[1][0]), page[1][1] - unit * (wide ? 1.3 : 1.7));
      ctx.globalAlpha = ease(t - 1.2); ctx.textAlign = 'left';
      ctx.fillText('The script underneath', Math.max(14, page[3][0]), h - unit * (wide ? 0.9 : 0.6));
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

// ---------- 3. The worked example: one clause, and the script under it ----------
function clause(box) {
  const $ = (q) => box.querySelector(q);
  const num = (id) => +$(`#${id}`).value, yes = (id) => $(`#${id}`).checked;
  const branches = [...box.querySelectorAll('[data-branch]')];
  $('fieldset').disabled = false;

  function update() {
    const kind = $('[name="deal"]:checked').value;
    const merged = num('c-merged'), sold = num('c-sold'), funded = num('c-funded');
    const met = { merged: merged <= 50, sold: sold >= 80, funded: funded <= 50 };
    for (const id of ['merged', 'sold', 'funded']) {
      $(`[data-out="${id}"]`).textContent = `${{ merged, sold, funded }[id]}%`;
      $(`[data-cond="${id}"]`).dataset.met = met[id] ? 'yes' : 'no';
      $(`[data-said="${id}"]`).textContent = met[id] ? 'Met. ' : 'Not met. ';
    }
    const waived = !yes('c-nowaiver');

    // Every condition on the path, in order, with what to say when it fails
    const path = {
      merger: [[met.merged, `The stockholders from before keep ${merged}% of the votes.`]],
      assets: [[met.sold, `${sold}% of the assets are sold, and the script asks for 80%.`], [yes('c-outside'), 'The buyer is part of the same company.']],
      funding: [[yes('c-more'), 'The round only raises money for the company.'], [met.funded, `The stockholders from before keep ${funded}% of the votes.`]],
      winding: [[yes('c-approved'), 'The board and stockholders have not approved it.']],
    }[kind].concat([[!waived, 'The preferred stockholders waived it in writing.']]);
    const failed = path.find(([ok]) => !ok);

    const here = branches.findIndex((b) => b.dataset.branch === kind);
    box.style.setProperty('--here', here);
    branches.forEach((b, i) => { b.classList.toggle('is-on', i === here); b.classList.toggle('is-before', i < here); b.classList.toggle('is-after', i > here); });
    $('[data-answer]').textContent = failed ? 'No' : 'Yes';
    $('[data-why]').textContent = failed ? failed[1] : 'Every condition on the path is met.';
    $('[data-open]').textContent = {
      merger: `Do stockholders who keep ${merged}% of the votes still have “control”?`,
      assets: `Is ${sold}% of the assets “substantially all” of them?`,
      funding: 'Did “control” change hands, or did the company just raise money?',
      winding: 'Does “winding up” start with the vote, or when the doors close?',
    }[kind] + (waived ? ' And can the preferred stockholders say it doesn’t count?' : '');
  }
  box.addEventListener('input', update);
  update();
}

const sheet = document.querySelector('[data-contract]');
if (sheet) contract(sheet);
document.querySelectorAll('[data-field]').forEach(field);
const box = document.querySelector('[data-clause]');
if (box) clause(box);
