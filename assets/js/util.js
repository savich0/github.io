// Safe DOM building: all text goes through textContent, all links through safeUrl.
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'href' || k === 'src') { const u = safeUrl(v); if (u) node.setAttribute(k, u); }
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

export function safeUrl(u) {
  if (!u) return null;
  try {
    const url = new URL(u, location.href);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

export function formatDate(d, opts = { year: 'numeric', month: 'short' }) {
  if (!d) return '';
  const date = new Date(`${String(d).slice(0, 10)}T12:00:00`);
  return isNaN(date) ? '' : date.toLocaleDateString('en-US', opts);
}

export function youtubeId(url) {
  try {
    const u = new URL(url);
    if (u.hostname === 'youtu.be') return u.pathname.slice(1).split('/')[0] || null;
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)) {
      if (u.searchParams.get('v')) return u.searchParams.get('v');
      const m = u.pathname.match(/^\/(shorts|embed|live)\/([\w-]{6,})/);
      if (m) return m[2];
    }
  } catch { /* not a URL */ }
  return null;
}

export const PLATFORM_LABEL = {
  youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', linkedin: 'LinkedIn', x: 'X', other: 'Video',
};
export const STATUS_LABEL = {
  available: 'Available', beta: 'Beta', in_development: 'In development', case_study: 'Case study',
};
