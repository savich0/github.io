// The reading page: where you are, how far you have read, and the notes.
const text = document.querySelector('.text');
const margin = document.querySelector('.margin');
const toc = document.querySelector('.toc');
const list = toc.querySelector('ol');
const wide = matchMedia('(min-width: 1220px)');
const noteBody = (n) => {
  const p = document.querySelector(`#fn${n} p`).cloneNode(true);
  p.querySelector('.back').remove();
  return p;
};
const refs = [...document.querySelectorAll('.fnref')];
const num = (ref) => ref.hash.slice(3);

// ---------- Notes beside the text ----------
const inText = refs.filter((r) => text.contains(r));
const sides = inText.map((ref) => {
  const side = document.createElement('div');
  side.className = 'side';
  const b = document.createElement('b');
  b.textContent = num(ref);
  side.append(b, ...noteBody(num(ref)).childNodes);
  side.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; }); // the column is a copy; the list below is the real one
  const on = (v) => () => { side.classList.toggle('is-on', v); ref.classList.toggle('is-on', v); };
  for (const node of [ref, side]) { node.addEventListener('pointerenter', on(true)); node.addEventListener('pointerleave', on(false)); }
  ref.addEventListener('focus', on(true));
  ref.addEventListener('blur', on(false));
  return side;
});
margin.append(...sides);

function placeNotes() {
  if (!wide.matches) return;
  const top = margin.getBoundingClientRect().top;
  const at = inText.map((r) => r.getBoundingClientRect().top - top - 2);
  const tall = sides.map((s) => s.offsetHeight);
  const y = at.slice();
  // Each note sits by its number, pushed down only as far as the one above needs.
  for (let i = 1; i < y.length; i++) y[i] = Math.max(y[i], y[i - 1] + tall[i - 1] + 9);
  // The last ones may not run past the end of the text.
  let floor = margin.offsetHeight;
  for (let i = y.length - 1; i >= 0 && y[i] + tall[i] > floor; i--) { y[i] = floor - tall[i]; floor = y[i] - 9; }
  sides.forEach((s, i) => { s.style.top = `${y[i]}px`; });
}

// ---------- Notes at the foot of the screen ----------
const sheet = document.createElement('aside');
sheet.className = 'sheet-note';
sheet.setAttribute('aria-label', 'Note');
sheet.setAttribute('aria-live', 'polite');
let from = null;
function closeNote(back) {
  if (!from) return;
  sheet.classList.remove('is-open');
  from.classList.remove('is-on');
  if (back) from.focus({ preventScroll: true });
  from = null;
}
function openNote(ref) {
  if (from === ref) return closeNote();
  from?.classList.remove('is-on');
  from = ref;
  ref.classList.add('is-on');
  const label = document.createElement('strong');
  label.textContent = `Note ${num(ref)}`;
  const shut = document.createElement('button');
  shut.type = 'button';
  shut.textContent = 'Close';
  shut.addEventListener('click', () => closeNote(true));
  sheet.replaceChildren(label, shut, noteBody(num(ref)));
  sheet.scrollTop = 0;
  sheet.classList.add('is-open');
  // Keep the number you tapped in view above the note.
  const gap = ref.getBoundingClientRect().bottom + 28 - (innerHeight - sheet.offsetHeight);
  if (gap > 0) scrollBy({ top: gap, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
document.body.append(sheet);
document.addEventListener('click', (e) => {
  const ref = e.target.closest?.('.fnref');
  if (ref && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    if (wide.matches && text.contains(ref)) { e.preventDefault(); return; } // already beside the text
    e.preventDefault();
    openNote(ref);
  } else if (!sheet.contains(e.target) || e.target.closest('a')) closeNote();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNote(true); });

// ---------- Where you are ----------
const line = document.createElement('div');
line.className = 'read-line';
document.body.append(line);
const parts = [...toc.querySelectorAll(':scope > ol > li')].map((li) => ({ li, target: document.querySelector(li.querySelector('a').hash) }));
const subs = [...toc.querySelectorAll('li li')].map((li) => ({ li, target: document.querySelector(li.querySelector('a').hash) }));
let marks = [];
let start = 0;
let end = 1;
function measure() {
  const y = scrollY;
  const top = (n) => n.getBoundingClientRect().top + y;
  marks = [parts, subs].map((group) => group.map((p) => ({ li: p.li, y: top(p.target) })));
  start = top(text);
  end = start + text.offsetHeight - innerHeight * .6;
  placeNotes();
  track();
}
let here = [];
function track() {
  const y = scrollY + innerHeight * .3;
  document.documentElement.style.setProperty('--read', Math.min(1, Math.max(0, (scrollY + innerHeight * .2 - start) / (end - start))).toFixed(4));
  const now = marks.map((group) => group.filter((m) => m.y <= y).at(-1)?.li);
  if (now[1] && !now[0]?.contains(now[1])) now[1] = undefined;
  if (now[0] === here[0] && now[1] === here[1]) return;
  here.forEach((li) => { li?.classList.remove('is-here'); li?.querySelector('a').removeAttribute('aria-current'); });
  here = now;
  here.forEach((li) => li?.classList.add('is-here'));
  (now[1] || now[0])?.querySelector('a').setAttribute('aria-current', 'location');
  // Keep the current line of a long list in view.
  const li = now[1] || now[0];
  if (li && list.scrollHeight > list.clientHeight) list.scrollTop += li.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientHeight / 2;
}
let queued = false;
addEventListener('scroll', () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; track(); });
}, { passive: true });
new ResizeObserver(measure).observe(text);
addEventListener('load', measure);
document.fonts?.ready.then(measure);
wide.addEventListener('change', () => { closeNote(); measure(); });
measure();
