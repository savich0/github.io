// Home page: the headline is a sentence of legalese, redlined into plain
// English. The HTML holds only the finished sentence, so it reads correctly
// without this script.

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

// Hold the space of the tallest view so nothing below moves.
function reserve() {
  const now = heading.dataset.view;
  heading.style.minHeight = '';
  let tallest = 0;
  for (const v of VIEWS) {
    heading.dataset.view = v;
    tallest = Math.max(tallest, heading.offsetHeight);
  }
  heading.dataset.view = now;
  heading.style.minHeight = `${tallest}px`;
}

const survivors = () => [...heading.querySelectorAll('.k, .i')];

function show(view, animate) {
  const from = heading.dataset.view;
  const words = survivors();
  const before = words.map((w) => (w.offsetParent === null ? null : w.getBoundingClientRect()));
  heading.classList.toggle('is-writing', animate && view === 'marked' && from === 'original');
  heading.dataset.view = view;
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

if (heading && controls) {
  build();
  heading.dataset.view = 'clean';
  controls.hidden = false;
  controls.addEventListener('change', (e) => { run++; show(e.target.value, !still.matches); });
  document.fonts.ready.then(() => {
    reserve();
    let width = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; reserve(); } });
    let seen = false;
    try { seen = sessionStorage.getItem('redline') === '1'; sessionStorage.setItem('redline', '1'); } catch { /* storage blocked */ }
    if (!still.matches && !seen) play();
  });
}

// "My name is … and I need help with …" carries over to the inquiry form.
// The name goes through sessionStorage so it never appears in a web address.
const ask = document.querySelector('[data-ask]');
ask?.addEventListener('submit', () => {
  try { sessionStorage.setItem('inquiry-name', ask.querySelector('#ask-name').value.trim()); } catch { /* storage blocked */ }
});
