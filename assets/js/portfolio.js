import { load, articleRow, videoCard, toolCard, empty } from './content.js';
import { el } from './util.js';

const GROUPS = [
  { key: 'writing', table: 'articles', title: 'Writing', blurb: 'Law review articles, essays and commentary.', render: articleRow, layout: 'list',
    search: ['title', 'publication', 'citation', 'abstract', 'tags'] },
  { key: 'videos', table: 'videos', title: 'Videos', blurb: 'Talks, interviews and short explainers.', render: videoCard, layout: 'grid',
    search: ['title', 'description', 'tags', 'platform'] },
  { key: 'tools', table: 'ai_tools', title: 'AI Tools', blurb: 'Legal AI plugins built to be grounded, supervised and confidential.', render: toolCard, layout: 'grid',
    search: ['name', 'tagline', 'description', 'features'] },
];

const root = document.querySelector('[data-portfolio]');
const chipsBox = document.querySelector('[data-type-chips]');
const search = document.querySelector('[data-portfolio-search]');
const stats = document.querySelector('[data-stats]');
const data = {};

const current = () => (GROUPS.some((g) => g.key === location.hash.slice(1)) ? location.hash.slice(1) : 'all');

function matches(row, fields, q) {
  if (!q) return true;
  return fields.some((f) => String([].concat(row[f] ?? '').join(' ')).toLowerCase().includes(q));
}

function draw() {
  const active = current();
  const q = (search.value || '').trim().toLowerCase();
  chipsBox.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.key === active)));
  const sections = [];
  for (const g of GROUPS) {
    if (active !== 'all' && active !== g.key) continue;
    const rows = (data[g.key] || []).filter((r) => matches(r, g.search, q));
    if (active === 'all' && !rows.length) continue;
    const body = rows.length
      ? el('div', { class: g.layout === 'grid' ? 'grid grid-3' : '' }, rows.map(g.render))
      : empty(q ? 'Nothing matches that search.' : `${g.title} coming soon.`);
    sections.push(el('section', { class: 'portfolio-group', id: `group-${g.key}` },
      el('div', { class: 'group-head' }, el('h2', {}, g.title), el('p', { class: 'muted' }, g.blurb)), body));
  }
  root.replaceChildren(...(sections.length ? sections : [empty(q ? 'Nothing matches that search.' : 'New work is on the way.')]));
}

function buildChips() {
  const total = GROUPS.reduce((n, g) => n + (data[g.key]?.length || 0), 0);
  const mk = (key, label, count) => {
    const b = el('button', { class: 'chip', type: 'button', 'data-key': key }, label, el('span', { class: 'chip-count' }, String(count)));
    b.addEventListener('click', () => {
      if (key === 'all') history.replaceState(null, '', location.pathname + location.search);
      else location.hash = key;
      draw();
    });
    return b;
  };
  chipsBox.replaceChildren(mk('all', 'All', total), ...GROUPS.map((g) => mk(g.key, g.title, data[g.key]?.length || 0)));
  stats.replaceChildren(...GROUPS.map((g) =>
    el('div', { class: 'stat' }, el('strong', {}, String(data[g.key]?.length || 0)), el('span', {}, g.title))));
}

Promise.all(GROUPS.map((g) => load(g.table).then((rows) => { data[g.key] = rows; }).catch((e) => { console.error(e); data[g.key] = []; })))
  .then(() => { buildChips(); draw(); });

search.addEventListener('input', draw);
window.addEventListener('hashchange', draw);
