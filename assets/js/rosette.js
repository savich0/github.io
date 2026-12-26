// Engraved rosettes, the line-work on stock certificates. Each ring is a band
// of evenly phased waves woven through one another, drawn once to its own
// canvas; CSS then turns the canvases against each other, which costs nothing.

// Ring: [inner radius, outer radius, waves, lines, ripple]
const PATTERNS = {
  certificate: [
    [0.66, 0.99, 48, 22, 12],
    [0.38, 0.76, 36, 22, 12],
    [0.10, 0.48, 16, 20, 8],
  ],
  medallion: [
    [0.72, 0.99, 48, 14, 16],
    [0.58, 0.82, 36, 12, 12],
  ],
  seal: [
    [0.50, 0.99, 30, 28, 10],
    [0.08, 0.62, 15, 24, 5],
  ],
};

const still = matchMedia('(prefers-reduced-motion: reduce)');
const visible = new IntersectionObserver((entries) => {
  for (const e of entries) e.target.classList.toggle('is-off', !e.isIntersecting);
});

function line(ctx, size, [inner, outer, waves, count, ripple], n) {
  const mid = (inner + outer) / 2;
  const half = (outer - inner) / 2;
  const phase = (n / count) * Math.PI * 2;
  const steps = waves * 20;
  ctx.beginPath();
  for (let s = 0; s <= steps; s++) {
    const a = (s / steps) * Math.PI * 2;
    const swell = 0.7 + 0.3 * Math.cos(ripple * a);
    const r = (mid + half * swell * Math.sin(waves * a + phase)) * size / 2;
    const x = size / 2 + r * Math.cos(a);
    const y = size / 2 + r * Math.sin(a);
    if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.stroke();
}

function engrave(host) {
  const rings = PATTERNS[host.dataset.rosette] || PATTERNS.certificate;
  const scale = Math.min(devicePixelRatio || 1, 2);
  const size = Math.round(host.clientWidth * scale);
  if (!size) return;
  const color = getComputedStyle(host).color;
  const queue = [];
  host.replaceChildren(...rings.map((ring, i) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    canvas.style.setProperty('--speed', `${200 + i * 70}s`);
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.9 * scale;
    for (let n = 0; n < ring[3]; n++) queue.push(() => line(ctx, size, ring, n));
    return canvas;
  }));
  // Cut the lines a few at a time, as an engraver would.
  const perFrame = still.matches ? queue.length : 1;
  (function cut() {
    queue.splice(0, perFrame).forEach((draw) => draw());
    if (queue.length) requestAnimationFrame(cut);
  })();
}

for (const host of document.querySelectorAll('[data-rosette]')) {
  let width = 0;
  new ResizeObserver(() => {
    // Phones fire resize as the address bar moves; only a real change redraws.
    if (Math.abs(host.clientWidth - width) < 24) return;
    width = host.clientWidth;
    engrave(host);
  }).observe(host);
  visible.observe(host);
}
