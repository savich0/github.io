// The flag behind each page's heading. The HTML and CSS already draw a flat
// one (stripes behind, a blue canton holding the text); this replaces it with
// cloth that moves. On the home page the stripes also grow out of the pen
// strokes in the headline: see `morph` below and home.js.

const RED = '#c8102e';
const BLUE = '#0a2a5c';
const still = matchMedia('(prefers-reduced-motion: reduce)');
const DROP = 44; // room under the section for the hem to swing
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const ease = (v) => 1 - (1 - clamp(v)) ** 3;
const mix = (a, b, t) => a + (b - a) * t;

const STAR = new Path2D();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 0.382 : 1;
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  STAR[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a));
}
STAR.closePath();

class Flag {
  constructor(host) {
    this.host = host;
    this.canton = host.querySelector('.canton');
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-hidden', 'true');
    this.ctx = this.canvas.getContext('2d');
    this.time = 40;
    this.wind = 1;
    this.gust = 0;
    // 0: a sheet of paper, 1: the flag
    this.morph = host.matches('.opening .hero') ? 0 : 1;
    this.strokes = []; // where the pen strokes sit on that sheet
    this.shown = true;
    host.prepend(this.canvas);
    host.classList.add('is-cloth');
    new ResizeObserver(() => this.measure()).observe(host);
    new IntersectionObserver(([e]) => { this.shown = e.isIntersecting; this.wake(); }).observe(host);
    still.addEventListener('change', () => this.wake());
    // A quick pointer stirs the air.
    host.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') this.gust = Math.min(0.9, this.gust + Math.hypot(e.movementX, e.movementY) / 2600);
    });
    this.measure();
  }

  measure() {
    const { host, canvas } = this;
    this.rows = Number(getComputedStyle(host).getPropertyValue('--rows'));
    this.w = host.clientWidth;
    this.h = host.clientHeight;
    this.cw = this.canton.offsetWidth;
    this.ch = this.canton.offsetHeight;
    const full = this.w * (this.h + DROP);
    this.scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5e6 / full));
    canvas.width = Math.round(this.w * this.scale);
    canvas.height = Math.round((this.h + DROP) * this.scale);
    canvas.style.height = `${this.h + DROP}px`;
    this.stripe = this.h / this.rows;
    this.swing = Math.min(this.stripe * 0.34, 25);
    this.wave = (Math.PI * 2) / clamp(this.w * 0.44, 260, 720);
    this.setStars();
    this.draw();
    this.wake();
  }

  // Fifty stars in the official arrangement, nine rows of six and five.
  // A tall canton (phones) keeps the same stagger with fewer in each row.
  setStars() {
    const tall = this.ch > this.cw;
    const [long, rows] = tall ? [4, Math.max(5, 2 * Math.round(this.ch / (this.cw / 4) / 2) + 1)] : [6, 9];
    const dx = this.cw / (long * 2);
    const dy = this.ch / (rows + 1);
    this.starSize = Math.min(dx, dy) * 0.56;
    this.stars = [];
    this.words = this.textBoxes();
    for (let r = 0; r < rows; r++) {
      const odd = r % 2;
      for (let c = 0; c < long - odd; c++) {
        const star = { x: dx * (1 + odd + c * 2), y: dy * (r + 1), beat: (r * 7 + c * 13) % 23 };
        star.quiet = this.words.some((b) => star.x > b.x0 - this.starSize && star.x < b.x1 + this.starSize && star.y > b.y0 - this.starSize && star.y < b.y1 + this.starSize);
        this.stars.push(star);
      }
    }
  }

  // Lines of text on the canton. Stars behind them stay faint so the words read.
  textBoxes() {
    const origin = this.host.getBoundingClientRect();
    const range = document.createRange();
    const boxes = [];
    const walk = document.createTreeWalker(this.canton, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      if (!walk.currentNode.data.trim() || walk.currentNode.parentElement.closest('.sr')) continue;
      range.selectNodeContents(walk.currentNode);
      for (const b of range.getClientRects()) boxes.push({ x0: b.left - origin.left, x1: b.right - origin.left, y0: b.top - origin.top, y1: b.bottom - origin.top });
    }
    return boxes;
  }

  // How far the cloth is pushed up or down at a point. The hoist is on the
  // left, where the text is, so that side stays almost still.
  push(x, y) {
    const reach = this.swing * this.wind * (x / this.w) ** 1.15;
    const a = x * this.wave - this.time + y * 0.0016;
    return reach * (Math.sin(a) + 0.3 * Math.sin(a * 2.1 + 1.3));
  }

  band(...edges) { this.trace(...edges); this.ctx.fill(); }

  trace(x0, x1, top, bottom, ripple) {
    const { ctx } = this;
    const step = 14;
    ctx.beginPath();
    for (let x = x0; ; x = Math.min(x1, x + step)) { ctx.lineTo(x, top + ripple * this.push(x, top)); if (x >= x1) break; }
    for (let x = x1; ; x = Math.max(x0, x - step)) { ctx.lineTo(x, bottom + ripple * this.push(x, bottom)); if (x <= x0) break; }
  }

  draw() {
    const { ctx, w, h, stripe, morph } = this;
    if (!w || !h) return;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.clearRect(0, 0, w, h + DROP);
    const ripple = smooth((morph - 0.35) / 0.65);
    const grow = ease((morph - 0.12) / 0.88);

    ctx.fillStyle = '#fff';
    this.band(0, w, -80, h, ripple);

    if (morph > 0.001) {
      ctx.fillStyle = RED;
      for (let i = 0, n = 0; i < this.rows; i += 2, n++) {
        const top = i ? i * stripe : -80;
        const bottom = (i + 1) * stripe;
        const from = this.strokes[n] || { x0: 0, x1: 0, y: (i + 0.5) * stripe, size: 0 };
        this.band(mix(from.x0, 0, grow), mix(from.x1, w, grow), mix(from.y, top, grow), mix(from.y + from.size, bottom, grow), ripple);
      }
      const reach = this.cw * ease(morph / 0.55);
      ctx.fillStyle = BLUE;
      this.band(0, reach, -80, this.ch, ripple);
      ctx.fillStyle = '#fff';
      for (const s of this.stars) {
        if (s.x > reach) continue;
        const glint = still.matches ? 0 : Math.max(0, Math.sin(this.time * 0.55 + s.beat)) ** 14;
        ctx.globalAlpha = (s.quiet ? 0.05 : 0.14 + 0.5 * glint) * ripple;
        const px = this.scale * this.starSize;
        ctx.setTransform(px, 0, 0, px, this.scale * s.x, this.scale * (s.y + this.push(s.x, s.y)));
        ctx.fill(STAR);
      }
      ctx.globalAlpha = 1;
      this.shade(ripple);
    }
  }

  // Folds: flat planes of shadow and light with a crisp edge, leaning a little.
  // The shadow is multiplied, so white turns sky blue and red turns deep red.
  shade(amount) {
    const { ctx, w, h } = this;
    if (amount < 0.02) return;
    const lean = -0.16;
    const x1 = w - lean * (h + DROP);
    const stops = Math.min(220, Math.ceil(x1 / 9));
    const dark = ctx.createLinearGradient(0, 0, x1, 0);
    const light = ctx.createLinearGradient(0, 0, x1, 0);
    for (let n = 0; n <= stops; n++) {
      const x = (n / stops) * x1;
      const slope = Math.cos(x * this.wave - this.time);
      const reach = amount * clamp(x / w) ** 0.8 * Math.min(1.2, this.wind);
      dark.addColorStop(n / stops, `rgb(150 188 238 / ${(0.82 * reach * smooth((-slope - 0.18) / 0.16)).toFixed(3)})`);
      light.addColorStop(n / stops, `rgb(255 255 255 / ${(0.13 * reach * smooth((slope - 0.72) / 0.12)).toFixed(3)})`);
    }
    ctx.save();
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    this.trace(0, w, -80, h, amount);
    ctx.clip();
    ctx.setTransform(this.scale, 0, lean * this.scale, this.scale, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, x1, h + DROP);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, x1, h + DROP);
    ctx.restore();
  }

  wake() {
    if (this.frame || still.matches || !this.shown) { if (still.matches) this.draw(); return; }
    let last = performance.now();
    const tick = (now) => {
      if (!this.shown || still.matches) { this.frame = 0; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.gust *= 0.985;
      this.wind += (1 + this.gust - this.wind) * 0.04;
      this.time += dt * 1.15 * this.wind;
      this.draw();
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  // Turn paper into flag (1) or flag into paper (0).
  async turn(to, animate) {
    const id = (this.turnId = (this.turnId || 0) + 1);
    const from = this.morph;
    if (!animate || from === to) { this.morph = to; this.draw(); return; }
    const start = performance.now();
    const span = 1150;
    while (id === this.turnId) {
      const at = clamp((await new Promise(requestAnimationFrame) - start) / span);
      this.morph = mix(from, to, at);
      if (at === 1) return;
    }
  }
}

const flags = new Map([...document.querySelectorAll('.flag')].map((host) => [host, new Flag(host)]));
export const flagOf = (host) => flags.get(host);
