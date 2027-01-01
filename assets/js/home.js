// Home page: the headline is a sentence of legalese, redlined into plain
// English, and the pen strokes then widen into the stripes of the flag. The
// HTML holds only the finished sentence, so it reads correctly without this.
import { flagOf } from './flag.js';

const DRAFT = [
  ['d', 'The undersigned hereby represents and warrants that it has read, and does'],
  ['i', 'You should'],
  ['k', 'understand'],
  ['d', 'in its entirety, each and'],
  ['k', 'every'],
  ['d', 'instrument, agreement and other'],
  ['k', 'document'],
  ['d', 'to which it is a signatory.'],
  ['i', 'you sign.'],
];
const VIEWS = ['original', 'marked', 'clean'];
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const heading = document.querySelector('[data-redline]');
const controls = document.querySelector('[data-views]');
const hero = heading?.closest('.flag');
const flag = hero && flagOf(hero);
let run = 0;

function build() {
  const spoken = document.createElement('span');
  spoken.className = 'sr';
  spoken.textContent = heading.textContent;
  const page = document.createElement('span');
  page.setAttribute('aria-hidden', 'true');
  let at = 0;
  for (const [kind, text] of DRAFT) {
    // Deletions stay whole so one stroke runs across line breaks;
    // everything that survives is split into words so each can move.
    for (const part of kind === 'd' ? [text] : text.split(' ')) {
      const span = document.createElement('span');
      span.className = kind;
      span.textContent = part;
      span.style.setProperty('--at', `${at.toFixed(2)}s`);
      page.append(span, ' ');
    }
    if (kind !== 'k') at += 0.22;
  }
  heading.replaceChildren(spoken, page);
  heading.classList.add('is-built');
}

function setView(view) {
  heading.dataset.view = view;
  hero.classList.toggle('is-paper', view !== 'clean');
}

// Hold the space of the tallest view so nothing below moves.
function reserve() {
  const now = heading.dataset.view;
  heading.style.minHeight = '';
  let tallest = 0;
  for (const v of VIEWS) {
    heading.dataset.view = v;
    tallest = Math.max(tallest, heading.offsetHeight);
  }
  heading.style.minHeight = `${tallest}px`;
  flag.setStars(); // laid out around the finished sentence
  heading.dataset.view = 'marked';
  flag.strokes = strokes();
  heading.dataset.view = now;
}

// Where each struck line sits, so the stripes can start from the same place.
function strokes() {
  const origin = hero.getBoundingClientRect();
  const lines = [];
  for (const cut of heading.querySelectorAll('.d')) {
    const size = parseFloat(getComputedStyle(cut).fontSize) * 0.085;
    for (const r of cut.getClientRects()) {
      const y = r.top - origin.top + (r.height - size) * 0.56;
      const same = lines.find((l) => Math.abs(l.y - y) < 4);
      if (same) { same.x0 = Math.min(same.x0, r.left - origin.left); same.x1 = Math.max(same.x1, r.right - origin.left); } else lines.push({ x0: r.left - origin.left, x1: r.right - origin.left, y, size });
    }
  }
  return lines.sort((a, b) => a.y - b.y);
}

const survivors = () => [...heading.querySelectorAll('.k, .i')];

function show(view, animate) {
  const from = heading.dataset.view;
  const words = survivors();
  const before = words.map((w) => (w.offsetParent === null ? null : w.getBoundingClientRect()));
  heading.classList.toggle('is-writing', animate && view === 'marked' && from === 'original');
  setView(view);
  flag.turn(view === 'clean' ? 1 : 0, animate);
  const radio = controls.querySelector(`[value="${view}"]`);
  if (radio) radio.checked = true;
  if (!animate || view === from) return;
  if (view !== 'clean' && from !== 'clean') {
    // Same size of text, slightly different line breaks: a soft reflow is enough.
    heading.lastElementChild.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });
    return;
  }
  // Each surviving word travels from its place in one view to its place in the next.
  words.forEach((w, n) => {
    const a = before[n];
    if (!a || w.offsetParent === null) return;
    const b = w.getBoundingClientRect();
    if (!a.height || !b.height) return;
    const s = a.height / b.height;
    w.animate(
      [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${s})` }, { transform: 'none' }],
      { duration: 900, delay: n * 35, easing: 'cubic-bezier(.3,.9,.2,1)', fill: 'backwards' },
    );
  });
}

async function play() {
  const me = ++run;
  const steps = [[() => show('original', false), 900], [() => show('marked', true), 2100], [() => show('clean', true), 0]];
  for (const [step, pause] of steps) {
    if (me !== run) return;
    step();
    await wait(pause);
  }
}

if (heading && controls && flag) {
  build();
  setView('clean');
  controls.hidden = false;
  controls.addEventListener('change', (e) => { run++; show(e.target.value, !still.matches); });
  document.fonts.ready.then(() => {
    reserve();
    let width = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; reserve(); } });
    // The page's head decides whether this visit gets the opening, and holds
    // the hero blank until here so the finished flag never flashes first.
    const opening = document.documentElement.classList.contains('opening');
    if (opening && !still.matches) play();
    document.documentElement.classList.remove('opening');
    try { sessionStorage.setItem('redline', '1'); } catch { /* storage blocked */ }
  });
}

// Practice folders: give every sheet the height of the tallest, so the tabs
// stay lined up along the top until the last one is in place.
const binder = document.querySelector('.binder');
if (binder) {
  const sheets = [...binder.querySelectorAll('.sheet-body')];
  let width = 0;
  new ResizeObserver(() => {
    if (binder.clientWidth === width) return;
    width = binder.clientWidth;
    binder.style.removeProperty('--sheet');
    binder.style.setProperty('--sheet', `${Math.max(...sheets.map((s) => s.offsetHeight))}px`);
  }).observe(binder);
}

// "My name is … and I need help with …" carries over to the inquiry form.
// The name goes through sessionStorage so it never appears in a web address.
const ask = document.querySelector('[data-ask]');
ask?.addEventListener('submit', () => {
  try { sessionStorage.setItem('inquiry-name', ask.querySelector('#ask-name').value.trim()); } catch { /* storage blocked */ }
});

// The envelope: sealed until it comes into view, then it opens itself. A click
// lets the letter out, and the AI page (see its head) grows out of that letter.
const envelope = document.querySelector('.envelope');
if (envelope && !still.matches) {
  envelope.classList.add('is-sealed');
  const seen = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    seen.disconnect();
    setTimeout(() => envelope.classList.remove('is-sealed'), 250);
  }, { threshold: 0.65 });
  seen.observe(envelope);
  for (const link of document.querySelectorAll('[data-open-mail]')) {
    link.addEventListener('click', (e) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab: let it
      e.preventDefault();
      envelope.classList.remove('is-sealed');
      envelope.classList.add('is-leaving');
      try { sessionStorage.setItem('letter', Date.now()); } catch { /* storage blocked */ }
      setTimeout(() => { location.href = link.href; }, 430);
    });
  }
  // Coming back with the Back button, the letter is in the envelope again.
  addEventListener('pageshow', (e) => { if (e.persisted) envelope.classList.remove('is-leaving'); });
}
