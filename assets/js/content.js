import { isConfigured } from './config.js';
import { getClient, publicFileUrl } from './supabase-client.js';
import { SAMPLE } from './sample-data.js';
import { el, formatDate, youtubeId, PLATFORM_LABEL, STATUS_LABEL } from './util.js';

const COLUMNS = {
  articles: 'id,title,publication,citation,published_on,abstract,pdf_path,external_url,tags',
  videos: 'id,title,platform,url,description,thumbnail_url,published_on,tags',
  ai_tools: 'id,name,tagline,description,features,status,link_url,demo_url',
};

async function load(table, limit) {
  if (!isConfigured()) return (SAMPLE[table] || []).slice(0, limit || undefined);
  const sb = await getClient();
  let q = sb.from(table).select(COLUMNS[table]).eq('is_published', true).order('sort_order', { ascending: true });
  if (table !== 'ai_tools') q = q.order('published_on', { ascending: false, nullsFirst: false });
  q = q.order('created_at', { ascending: false });
  if (limit) q = q.limit(limit);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
}

const empty = (msg) => el('div', { class: 'empty' }, msg);

// ---------- Articles ----------
function articleLinks(a) {
  const pdf = publicFileUrl(a.pdf_path);
  return [
    pdf && el('a', { class: 'btn btn-sm', href: pdf, target: '_blank', rel: 'noopener' }, 'Read PDF'),
    a.external_url && el('a', { class: 'btn btn-sm btn-ghost', href: a.external_url, target: '_blank', rel: 'noopener' }, 'View at publisher'),
  ].filter(Boolean);
}

function articleCard(a) {
  const pdf = publicFileUrl(a.pdf_path);
  return el('article', { class: 'card' },
    el('div', { class: 'meta' }, [a.publication, formatDate(a.published_on)].filter(Boolean).join(' · ')),
    el('h3', {}, a.title),
    a.abstract && el('p', {}, a.abstract.length > 180 ? `${a.abstract.slice(0, 177)}…` : a.abstract),
    el('div', { class: 'actions' },
      pdf && el('a', { href: pdf, target: '_blank', rel: 'noopener' }, 'Read PDF →'),
      a.external_url && el('a', { href: a.external_url, target: '_blank', rel: 'noopener' }, 'Publisher →'),
      !pdf && !a.external_url && el('a', { href: 'articles.html' }, 'All writing →')));
}

function articleRow(a) {
  return el('article', { class: 'article-row' },
    el('div', { class: 'date' }, formatDate(a.published_on) || '—'),
    el('div', {},
      el('h3', {}, a.title),
      a.publication && el('div', { class: 'pub' }, a.publication),
      a.citation && el('div', { class: 'cite' }, a.citation),
      a.abstract && el('p', { class: 'abstract' }, a.abstract),
      a.tags?.length && el('div', { class: 'tags' }, a.tags.map((t) => el('span', { class: 'tag' }, t)))),
    el('div', { class: 'links' }, articleLinks(a)));
}

// ---------- Videos ----------
function videoCard(v) {
  const yt = v.platform === 'youtube' ? youtubeId(v.url) : null;
  const thumbSrc = v.thumbnail_url || (yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null);
  const thumb = el('div', { class: 'video-thumb' },
    thumbSrc ? el('img', { src: thumbSrc, alt: '', loading: 'lazy' }) : el('span', { class: 'platform-label' }, PLATFORM_LABEL[v.platform] || 'Video'));
  if (yt) {
    const play = el('button', { class: 'play', 'aria-label': `Play ${v.title}` });
    play.addEventListener('click', () => {
      thumb.replaceChildren(el('iframe', {
        src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt)}?autoplay=1`,
        title: v.title, allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true,
      }));
    });
    thumb.append(play);
  } else {
    thumb.append(el('a', { class: 'play', href: v.url, target: '_blank', rel: 'noopener', 'aria-label': `Watch ${v.title} on ${PLATFORM_LABEL[v.platform] || 'the platform'}` }));
  }
  return el('article', { class: 'card', 'data-platform': v.platform },
    thumb,
    el('span', { class: 'platform' }, [PLATFORM_LABEL[v.platform], formatDate(v.published_on)].filter(Boolean).join(' · ')),
    el('h3', {}, v.title),
    v.description && el('p', {}, v.description),
    el('div', { class: 'actions' }, el('a', { href: v.url, target: '_blank', rel: 'noopener' }, `Open on ${PLATFORM_LABEL[v.platform] || 'site'} →`)));
}

// ---------- AI tools ----------
function toolCard(t) {
  return el('article', { class: 'card tool' },
    el('div', { class: 'tool-head' }, el('h3', {}, t.name), el('span', { class: `badge ${t.status}` }, STATUS_LABEL[t.status] || t.status)),
    t.tagline && el('div', { class: 'tagline' }, t.tagline),
    t.description && el('p', {}, t.description),
    t.features?.length && el('ul', {}, t.features.map((f) => el('li', {}, f))),
    (t.link_url || t.demo_url) && el('div', { class: 'actions' },
      t.demo_url && el('a', { href: t.demo_url, target: '_blank', rel: 'noopener' }, 'Watch demo →'),
      t.link_url && el('a', { href: t.link_url, target: '_blank', rel: 'noopener' }, 'Learn more →')));
}

// ---------- Filters (full pages) ----------
function setupFilters(rows, { container, render, searchFields, facet, facetLabel }) {
  const search = document.querySelector('[data-filter-search]');
  const chipsBox = document.querySelector('[data-filter-chips]');
  let active = 'all';
  const values = [...new Set(rows.flatMap((r) => [].concat(r[facet] || [])))].filter(Boolean).sort();
  if (chipsBox) {
    const mk = (val, label) => {
      const b = el('button', { class: 'chip', type: 'button', 'aria-pressed': String(val === active) }, label);
      b.addEventListener('click', () => {
        active = val;
        chipsBox.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
        draw();
      });
      return b;
    };
    chipsBox.replaceChildren(mk('all', 'All'), ...values.map((v) => mk(v, facetLabel ? facetLabel(v) : v)));
    if (values.length < 2) chipsBox.hidden = true;
  }
  search?.addEventListener('input', draw);
  function draw() {
    const q = (search?.value || '').trim().toLowerCase();
    const shown = rows.filter((r) =>
      (active === 'all' || [].concat(r[facet] || []).includes(active)) &&
      (!q || searchFields.some((f) => String([].concat(r[f] ?? '').join(' ')).toLowerCase().includes(q))));
    container.replaceChildren(...(shown.length ? shown.map(render) : [empty('Nothing matches that search.')]));
  }
  draw();
}

// ---------- Boot ----------
const RENDER = {
  'articles:compact': articleCard, 'articles:full': articleRow,
  'videos:compact': videoCard, 'videos:full': videoCard,
  'ai_tools:compact': toolCard, 'ai_tools:full': toolCard,
};
const EMPTY = {
  articles: 'Articles are on the way.', videos: 'Videos are on the way.', ai_tools: 'Tool write-ups are on the way.',
};

for (const box of document.querySelectorAll('[data-feed]')) {
  const table = box.dataset.feed;
  const variant = box.dataset.variant || 'compact';
  const render = RENDER[`${table}:${variant}`];
  load(table, Number(box.dataset.limit) || 0)
    .then((rows) => {
      if (!rows.length) {
        // On the home page, hide a section until it has content.
        if (variant === 'compact') { const sec = box.closest('section'); if (sec) sec.hidden = true; return; }
        box.replaceChildren(empty(EMPTY[table])); return;
      }
      if (variant === 'full' && table === 'articles') {
        setupFilters(rows, { container: box, render, searchFields: ['title', 'publication', 'citation', 'abstract', 'tags'], facet: 'tags' });
      } else if (variant === 'full' && table === 'videos') {
        setupFilters(rows, { container: box, render, searchFields: ['title', 'description', 'tags'], facet: 'platform', facetLabel: (p) => PLATFORM_LABEL[p] || p });
      } else {
        box.replaceChildren(...rows.map(render));
      }
    })
    .catch((err) => {
      console.error(err);
      box.replaceChildren(empty('This section could not load right now. Please try again shortly.'));
    });
}
