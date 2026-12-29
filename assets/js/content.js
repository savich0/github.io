import { isConfigured } from './config.js';
import { getClient, publicFileUrl } from './supabase-client.js';
import { SAMPLE } from './sample-data.js';
import { HOSTED } from './hosted-articles.js';
import { el, formatDate, youtubeId, PLATFORM_LABEL, STATUS_LABEL } from './util.js';

const COLUMNS = {
  articles: 'id,title,publication,citation,published_on,abstract,pdf_path,external_url,tags',
  videos: 'id,title,platform,url,description,thumbnail_url,published_on,tags',
  ai_tools: 'id,name,tagline,description,features,status,link_url,demo_url,audience',
};

// Articles with their own page on this site head the list, above any added in the admin.
export async function load(table, limit) {
  if (table !== 'articles') return fetchRows(table, limit);
  const rows = await fetchRows(table, limit).catch((err) => { console.error(err); return []; });
  return [...HOSTED, ...rows].slice(0, limit || undefined);
}

async function fetchRows(table, limit) {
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

export const empty = (msg) => el('div', { class: 'empty' }, msg);

// ---------- Articles ----------
function articleLinks(a) {
  const pdf = publicFileUrl(a.pdf_path);
  return [
    a.page && el('a', { class: 'btn btn-sm', href: a.page }, 'Read the article'),
    pdf && el('a', { class: 'btn btn-sm', href: pdf, target: '_blank', rel: 'noopener' }, 'Read PDF'),
    a.external_url && el('a', { class: 'btn btn-sm btn-ghost', href: a.external_url, target: '_blank', rel: 'noopener' }, 'View at publisher'),
  ].filter(Boolean);
}

export function articleRow(a) {
  return el('article', { class: 'article-row' },
    el('div', { class: 'date' }, formatDate(a.published_on) || a.state || '—'),
    el('div', {},
      el('h3', {}, a.page ? el('a', { href: a.page }, a.title) : a.title),
      a.publication && el('div', { class: 'pub' }, a.publication),
      a.citation && el('div', { class: 'cite' }, a.citation),
      a.abstract && el('p', { class: 'abstract' }, a.abstract),
      a.tags?.length && el('div', { class: 'tags' }, a.tags.map((t) => el('span', {}, t)))),
    el('div', { class: 'links' }, articleLinks(a)));
}

// ---------- Videos ----------
export function videoCard(v) {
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
    el('div', { class: 'actions' }, el('a', { href: v.url, target: '_blank', rel: 'noopener' }, `Open on ${PLATFORM_LABEL[v.platform] || 'site'}`)));
}

// ---------- AI tools ----------
export function toolEntry(t) {
  return el('article', { class: 'entry' },
    el('span', { class: 'who' }, STATUS_LABEL[t.status] || t.status),
    el('h3', {}, el('span', {}, t.name)),
    t.tagline && el('p', {}, t.tagline),
    t.description && el('p', {}, t.description),
    t.features?.length && el('ul', {}, t.features.map((f) => el('li', {}, f))),
    (t.link_url || t.demo_url) && el('div', { class: 'actions' },
      t.demo_url && el('a', { href: t.demo_url, target: '_blank', rel: 'noopener' }, 'Watch the demo'),
      t.link_url && el('a', { href: t.link_url, target: '_blank', rel: 'noopener' }, 'Learn more')));
}

// ---------- Profile photo ----------
export async function loadPhotoUrl() {
  if (!isConfigured()) return null;
  const sb = await getClient();
  const { data } = await sb.from('site_profile').select('photo_path,updated_at').eq('id', 1).maybeSingle();
  if (!data?.photo_path) return null;
  return `${publicFileUrl(data.photo_path)}?v=${encodeURIComponent(data.updated_at || '')}`;
}

const photoBoxes = document.querySelectorAll('[data-photo]');
if (photoBoxes.length) {
  loadPhotoUrl().then((url) => {
    if (!url) return;
    photoBoxes.forEach((box) => {
      const img = el('img', { src: url, alt: 'Jonathan G. Savich', loading: 'eager' });
      img.addEventListener('load', () => box.classList.add('has-photo'));
      const holder = box.querySelector('img, .monogram');
      if (holder) holder.replaceWith(img); else box.append(img);
    });
  }).catch(console.error);
}

// ---------- Boot ----------
const RENDER = { articles: articleRow, videos: videoCard, ai_tools: toolEntry };
const EMPTY = {
  articles: 'Articles are on the way.', videos: 'Videos are on the way.', ai_tools: 'Tool write-ups are on the way.',
};

for (const box of document.querySelectorAll('[data-feed]')) {
  const table = box.dataset.feed;
  const render = RENDER[table];
  load(table, Number(box.dataset.limit) || 0)
    .then((all) => {
      const rows = box.dataset.audience ? all.filter((r) => (r.audience || 'lawyer') === box.dataset.audience) : all;
      if (!rows.length) {
        // Optional feeds add to what is already on the page, so none is fine.
        if (!('optional' in box.dataset)) box.replaceChildren(empty(box.dataset.empty || EMPTY[table]));
        return;
      }
      // Home page sections stay hidden until they have something to show.
      const sec = box.closest('section[hidden]');
      if (sec) sec.hidden = false;
      box.replaceChildren(...rows.map(render));
    })
    .catch((err) => {
      console.error(err);
      if (!('optional' in box.dataset)) box.replaceChildren(empty('This section could not load right now. Please try again shortly.'));
    });
}
