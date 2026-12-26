import { isConfigured } from './config.js';
import { getClient, publicFileUrl } from './supabase-client.js';
import { el, formatDate, PLATFORM_LABEL, STATUS_LABEL } from './util.js';

const root = document.getElementById('admin-root');
let sb = null;

const AUDIENCE_LABEL = { lawyer: 'Pro tool for lawyers', client: 'Client-facing' };

// ---------- Content definitions (drive the generic editor) ----------
const CONTENT = {
  articles: {
    label: 'Articles', singular: 'article',
    columns: [['title', 'Title'], ['publication', 'Publication'], ['published_on', 'Date', formatDate], ['is_published', 'Live', yesNo]],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'publication', label: 'Publication / journal', type: 'text', hint: 'e.g. Thomas M. Cooley Law Review' },
      { name: 'citation', label: 'Citation', type: 'text', hint: 'e.g. 41 T.M. Cooley L. Rev. 123 (2026)' },
      { name: 'published_on', label: 'Publication date', type: 'date' },
      { name: 'abstract', label: 'Abstract', type: 'textarea' },
      { name: 'pdf_path', label: 'PDF', type: 'file', accept: 'application/pdf', hint: 'Upload the article PDF (max 25 MB). Only post PDFs you have the right to share.' },
      { name: 'external_url', label: 'Publisher / SSRN link', type: 'url' },
      { name: 'tags', label: 'Topics', type: 'tags', hint: 'Comma-separated, e.g. Legal Ethics, AI' },
      { name: 'sort_order', label: 'Sort order', type: 'number', hint: 'Lower numbers show first; leave 0 to sort by date.' },
      { name: 'is_published', label: 'Show on the site', type: 'checkbox' },
    ],
  },
  videos: {
    label: 'Videos', singular: 'video',
    columns: [['title', 'Title'], ['platform', 'Platform', (p) => PLATFORM_LABEL[p] || p], ['published_on', 'Date', formatDate], ['is_published', 'Live', yesNo]],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'platform', label: 'Platform', type: 'select', options: Object.entries(PLATFORM_LABEL), required: true },
      { name: 'url', label: 'Video link', type: 'url', required: true, hint: 'YouTube links play on the page; others open on the platform.' },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'thumbnail_url', label: 'Thumbnail image URL', type: 'url', hint: 'Optional. YouTube thumbnails are added automatically.' },
      { name: 'published_on', label: 'Date posted', type: 'date' },
      { name: 'tags', label: 'Topics', type: 'tags' },
      { name: 'sort_order', label: 'Sort order', type: 'number' },
      { name: 'is_published', label: 'Show on the site', type: 'checkbox' },
    ],
  },
  ai_tools: {
    label: 'AI Tools', singular: 'tool',
    columns: [['name', 'Name'], ['audience', 'For', (a) => AUDIENCE_LABEL[a] || a], ['status', 'Status', (s) => STATUS_LABEL[s] || s], ['is_published', 'Live', yesNo]],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'audience', label: 'Who it’s for', type: 'select', options: Object.entries(AUDIENCE_LABEL), required: true, hint: 'Client-facing tools and pro tools for lawyers show in separate sections.' },
      { name: 'tagline', label: 'One-line summary', type: 'text' },
      { name: 'status', label: 'Status', type: 'select', options: Object.entries(STATUS_LABEL), required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'features', label: 'Key features', type: 'lines', hint: 'One per line.' },
      { name: 'demo_url', label: 'Demo video link', type: 'url' },
      { name: 'link_url', label: 'Product / repository link', type: 'url' },
      { name: 'sort_order', label: 'Sort order', type: 'number' },
      { name: 'is_published', label: 'Show on the site', type: 'checkbox' },
    ],
  },
};

const INQUIRY_STATUS = ['new', 'contacted', 'conflict_check', 'engaged', 'declined', 'closed'];
const AREA_LABEL = { corporate: 'Corporate & startup', constitutional: 'Constitutional law', contracts: 'Contracts', general: 'General practice', ai_governance: 'AI governance', other: 'Other' };
const TIMELINE_LABEL = { urgent: 'Urgent (days)', weeks: 'Within a few weeks', months: 'Within a few months', exploring: 'Just exploring' };

function yesNo(v) { return el('span', { class: `pill ${v ? 'yes' : ''}` }, v ? 'Live' : 'Draft'); }
const human = (s) => String(s || '').replace(/_/g, ' ');

// ---------- Boot ----------
(async function boot() {
  if (!isConfigured()) {
    root.replaceChildren(el('div', { class: 'empty login-card' },
      el('h3', {}, 'Connect Supabase first'),
      el('p', {}, 'Add your project URL and publishable key to assets/js/config.js, then reload this page.')));
    return;
  }
  sb = await getClient();
  sb.auth.onAuthStateChange((event) => { if (event === 'SIGNED_OUT') showLogin(); });
  const { data: { session } } = await sb.auth.getSession();
  session ? showDashboard() : showLogin();
})();

function showLogin(message) {
  const form = el('form', { class: 'panel login-card' },
    el('h2', {}, 'Sign in'),
    el('p', { class: 'muted' }, 'Site administration.'),
    el('div', { class: 'field' }, el('label', { for: 'em' }, 'Email'), el('input', { id: 'em', name: 'email', type: 'email', required: true, autocomplete: 'username' })),
    el('div', { class: 'field' }, el('label', { for: 'pw' }, 'Password'), el('input', { id: 'pw', name: 'password', type: 'password', required: true, autocomplete: 'current-password' })),
    el('button', { class: 'btn', type: 'submit' }, 'Sign in'),
    el('div', { class: 'form-status error', id: 'login-status' }, message || ''));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({ email: form.email.value, password: form.password.value });
    if (error) { form.querySelector('#login-status').textContent = error.message; return; }
    showDashboard();
  });
  root.replaceChildren(form);
}

async function showDashboard() {
  const { data: isAdmin, error } = await sb.rpc('is_admin');
  if (error || !isAdmin) {
    await sb.auth.signOut();
    showLogin('This account is not an administrator of the site.');
    return;
  }
  const tabs = [['inquiries', 'Inquiries'], ...Object.entries(CONTENT).map(([k, v]) => [k, v.label]), ['profile', 'Profile photo']];
  const tabBar = el('div', { class: 'tabs', role: 'tablist' });
  const panel = el('div');
  const signOut = el('button', { class: 'btn btn-sm btn-ghost', type: 'button' }, 'Sign out');
  signOut.addEventListener('click', () => sb.auth.signOut());
  root.replaceChildren(el('div', { class: 'toolbar' }, el('h1', { style: 'font-size:2rem;margin:0' }, 'Site admin'), signOut), tabBar, panel);

  const select = (key) => {
    tabBar.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.key === key)));
    if (key === 'inquiries') renderInquiries(panel);
    else if (key === 'profile') renderProfile(panel);
    else renderContent(panel, key);
    history.replaceState(null, '', `#${key}`);
  };
  for (const [key, label] of tabs) {
    const b = el('button', { role: 'tab', type: 'button', 'data-key': key }, label);
    b.addEventListener('click', () => select(key));
    tabBar.append(b);
  }
  updateNewCount(tabBar);
  select(tabs.some(([k]) => k === location.hash.slice(1)) ? location.hash.slice(1) : 'inquiries');
}

async function updateNewCount(tabBar) {
  const { count } = await sb.from('intake_submissions').select('id', { count: 'exact', head: true }).eq('status', 'new');
  const btn = tabBar.querySelector('[data-key="inquiries"]');
  btn.querySelector('.count')?.remove();
  if (count) btn.append(el('span', { class: 'count' }, String(count)));
}

// ---------- Inquiries ----------
async function renderInquiries(panel) {
  panel.replaceChildren(el('p', { class: 'muted' }, 'Loading…'));
  const { data, error } = await sb.from('intake_submissions').select('*').order('created_at', { ascending: false });
  if (error) { panel.replaceChildren(el('div', { class: 'empty' }, error.message)); return; }
  if (!data.length) { panel.replaceChildren(el('div', { class: 'empty' }, 'No inquiries yet.')); return; }
  const tbody = el('tbody');
  for (const r of data) {
    const tr = el('tr', { class: 'clickable', tabindex: '0' },
      el('td', {}, new Date(r.created_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })),
      el('td', {}, el('strong', {}, r.full_name), r.organization ? el('div', { class: 'muted' }, r.organization) : null),
      el('td', {}, AREA_LABEL[r.practice_area] || r.practice_area),
      el('td', {}, r.jurisdiction),
      el('td', {}, el('span', { class: `pill ${r.status === 'new' ? 'new' : ''}` }, human(r.status))));
    const open = () => openInquiry(r, () => renderInquiries(panel));
    tr.addEventListener('click', open);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    tbody.append(tr);
  }
  panel.replaceChildren(el('table', { class: 'data' },
    el('thead', {}, el('tr', {}, ['Received', 'Name', 'Area', 'Jurisdiction', 'Status'].map((h) => el('th', {}, h)))), tbody));
}

function openInquiry(r, refresh) {
  const statusSel = el('select', { id: 'inq-status' }, INQUIRY_STATUS.map((s) => el('option', { value: s, selected: s === r.status }, human(s))));
  const notes = el('textarea', { id: 'inq-notes', placeholder: 'Private notes: conflict check result, follow-ups…' });
  notes.value = r.admin_notes || '';
  const rows = [
    ['Email', el('a', { href: `mailto:${r.email}` }, r.email)], ['Phone', r.phone], ['Client type', r.client_type],
    ['Organization', r.organization], ['Jurisdiction', r.jurisdiction], ['Practice area', AREA_LABEL[r.practice_area]],
    ['Timeline', TIMELINE_LABEL[r.timeline]], ['Other parties', r.other_parties], ['Heard about me', r.referral_source],
    ['Summary', r.summary], ['Received', new Date(r.created_at).toLocaleString()],
  ].filter(([, v]) => v);
  const dlg = dialog(`Inquiry: ${r.full_name}`,
    [el('dl', { class: 'kv' }, rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])),
     el('div', { class: 'field' }, el('label', { for: 'inq-status' }, 'Status'), statusSel),
     el('div', { class: 'field' }, el('label', { for: 'inq-notes' }, 'Notes'), notes)],
    [
      ['Delete', 'btn btn-sm btn-ghost', async () => {
        if (!confirm('Delete this inquiry permanently?')) return false;
        const { error } = await sb.from('intake_submissions').delete().eq('id', r.id);
        if (error) { alert(error.message); return false; }
        refresh();
      }],
      ['Save', 'btn btn-sm', async () => {
        const { error } = await sb.from('intake_submissions').update({ status: statusSel.value, admin_notes: notes.value || null }).eq('id', r.id);
        if (error) { alert(error.message); return false; }
        refresh(); updateNewCount(document.querySelector('.tabs'));
      }],
    ]);
  dlg.showModal();
}

// ---------- Content (articles, videos, tools) ----------
async function renderContent(panel, table) {
  const def = CONTENT[table];
  const add = el('button', { class: 'btn btn-sm', type: 'button' }, `Add ${def.singular}`);
  add.addEventListener('click', () => openEditor(table, null, () => renderContent(panel, table)));
  panel.replaceChildren(el('div', { class: 'toolbar' }, el('p', { class: 'muted', style: 'margin:0' }, 'Drafts stay hidden until “Show on the site” is ticked.'), add),
    el('p', { class: 'muted' }, 'Loading…'));
  const { data, error } = await sb.from(table).select('*').order('sort_order').order('created_at', { ascending: false });
  if (error) { panel.lastChild.replaceWith(el('div', { class: 'empty' }, error.message)); return; }
  if (!data.length) { panel.lastChild.replaceWith(el('div', { class: 'empty' }, `No ${def.label.toLowerCase()} yet.`)); return; }
  const tbody = el('tbody');
  for (const r of data) {
    const tr = el('tr', { class: 'clickable', tabindex: '0' },
      def.columns.map(([k, , fmt]) => el('td', {}, fmt ? fmt(r[k]) : (r[k] ?? ''))));
    const open = () => openEditor(table, r, () => renderContent(panel, table));
    tr.addEventListener('click', open);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    tbody.append(tr);
  }
  panel.lastChild.replaceWith(el('table', { class: 'data' },
    el('thead', {}, el('tr', {}, def.columns.map(([, h]) => el('th', {}, h)))), tbody));
}

function openEditor(table, row, refresh) {
  const def = CONTENT[table];
  const inputs = {};
  const body = def.fields.map((f) => {
    const id = `f-${f.name}`;
    const current = row?.[f.name];
    let input;
    if (f.type === 'textarea' || f.type === 'lines') {
      input = el('textarea', { id, rows: f.type === 'lines' ? 4 : 6 });
      input.value = f.type === 'lines' ? (current || []).join('\n') : (current || '');
    } else if (f.type === 'select') {
      input = el('select', { id, required: f.required }, f.options.map(([v, l]) => el('option', { value: v, selected: v === (current ?? f.options[0][0]) }, l)));
    } else if (f.type === 'checkbox') {
      input = el('input', { id, type: 'checkbox', checked: Boolean(current) });
      inputs[f.name] = input;
      return el('div', { class: 'field' }, el('label', { class: 'check' }, input, f.label));
    } else if (f.type === 'file') {
      input = el('input', { id, type: 'file', accept: f.accept });
      const existing = current ? el('div', { class: 'hint' }, 'Current file: ', el('a', { href: publicFileUrl(current), target: '_blank', rel: 'noopener' }, current.split('/').pop())) : null;
      const removeBox = current ? el('input', { type: 'checkbox' }) : null;
      inputs[f.name] = { file: input, remove: removeBox, current };
      return el('div', { class: 'field' }, el('label', { for: id }, f.label), input, existing,
        removeBox && el('label', { class: 'check' }, removeBox, 'Remove current file'), f.hint && el('span', { class: 'hint' }, f.hint));
    } else {
      input = el('input', { id, type: f.type === 'tags' ? 'text' : f.type, required: f.required });
      input.value = f.type === 'tags' ? (current || []).join(', ') : (current ?? (f.type === 'number' ? 0 : ''));
    }
    if (f.required) input.required = true;
    inputs[f.name] = input;
    return el('div', { class: 'field' },
      el('label', { for: id }, f.label, f.required ? el('span', { class: 'req' }, ' *') : null),
      input, f.hint && el('span', { class: 'hint' }, f.hint));
  });
  const formEl = el('form', { id: 'editor-form' }, body);

  const buttons = [];
  if (row) buttons.push(['Delete', 'btn btn-sm btn-ghost', async () => {
    if (!confirm(`Delete this ${def.singular}?`)) return false;
    if (row.pdf_path) await sb.storage.from('articles').remove([row.pdf_path]);
    const { error } = await sb.from(table).delete().eq('id', row.id);
    if (error) { alert(error.message); return false; }
    refresh();
  }]);
  buttons.push(['Save', 'btn btn-sm', async () => {
    if (!formEl.reportValidity()) return false;
    const payload = {};
    for (const f of def.fields) {
      const inp = inputs[f.name];
      if (f.type === 'checkbox') payload[f.name] = inp.checked;
      else if (f.type === 'number') payload[f.name] = Number(inp.value) || 0;
      else if (f.type === 'tags') payload[f.name] = inp.value.split(',').map((s) => s.trim()).filter(Boolean);
      else if (f.type === 'lines') payload[f.name] = inp.value.split('\n').map((s) => s.trim()).filter(Boolean);
      else if (f.type === 'file') {
        const file = inp.file.files[0];
        if (file) {
          const path = `${new Date().getFullYear()}/${Date.now()}-${file.name.toLowerCase().replace(/[^a-z0-9.]+/g, '-')}`;
          const { error } = await sb.storage.from('articles').upload(path, file, { contentType: file.type, upsert: false });
          if (error) { alert(`Upload failed: ${error.message}`); return false; }
          if (inp.current) await sb.storage.from('articles').remove([inp.current]);
          payload[f.name] = path;
        } else if (inp.remove?.checked) {
          await sb.storage.from('articles').remove([inp.current]);
          payload[f.name] = null;
        }
      } else payload[f.name] = inp.value.trim() || null;
    }
    const q = row ? sb.from(table).update(payload).eq('id', row.id) : sb.from(table).insert(payload);
    const { error } = await q;
    if (error) { alert(error.message); return false; }
    refresh();
  }]);
  dialog(row ? `Edit ${def.singular}` : `New ${def.singular}`, [formEl], buttons).showModal();
}

// ---------- Profile photo ----------
async function renderProfile(panel) {
  panel.replaceChildren(el('p', { class: 'muted' }, 'Loading…'));
  const { data, error } = await sb.from('site_profile').select('*').eq('id', 1).single();
  if (error) { panel.replaceChildren(el('div', { class: 'empty' }, error.message)); return; }
  const current = data.photo_path;
  const frame = el('div', { class: 'portrait admin-portrait' },
    current ? el('img', { src: `${publicFileUrl(current)}?v=${Date.now()}`, alt: 'Current photo' }) : el('span', { class: 'monogram' }, 'JS'));
  const input = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', id: 'photo-file' });
  const status = el('div', { class: 'form-status' });
  const upload = el('button', { class: 'btn btn-sm', type: 'button' }, current ? 'Replace photo' : 'Upload photo');
  upload.addEventListener('click', async () => {
    const file = input.files[0];
    if (!file) { status.textContent = 'Choose an image first.'; return; }
    if (file.size > 10 * 1024 * 1024) { status.textContent = 'Please use an image under 10 MB.'; return; }
    upload.disabled = true; status.textContent = 'Uploading…';
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `profile/headshot-${Date.now()}.${ext}`;
    const up = await sb.storage.from('articles').upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) { status.textContent = `Upload failed: ${up.error.message}`; upload.disabled = false; return; }
    const { error: e2 } = await sb.from('site_profile').update({ photo_path: path }).eq('id', 1);
    if (e2) { status.textContent = e2.message; upload.disabled = false; return; }
    if (current) await sb.storage.from('articles').remove([current]);
    renderProfile(panel);
  });
  const remove = current && el('button', { class: 'btn btn-sm btn-ghost', type: 'button' }, 'Remove photo');
  remove?.addEventListener('click', async () => {
    if (!confirm('Remove your photo from the site?')) return;
    await sb.from('site_profile').update({ photo_path: null }).eq('id', 1);
    await sb.storage.from('articles').remove([current]);
    renderProfile(panel);
  });
  panel.replaceChildren(el('div', { class: 'profile-admin' }, frame,
    el('div', {},
      el('h3', {}, 'Your photo'),
      el('p', { class: 'muted' }, 'Shown on the home page and the Media page. A portrait-orientation headshot works best (about 1200 × 1500 px, JPG, PNG or WebP).'),
      el('div', { class: 'field' }, el('label', { for: 'photo-file' }, 'Choose image'), input),
      el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, upload, remove),
      status)));
}

// ---------- Dialog helper ----------
function dialog(title, bodyNodes, buttons) {
  const dlg = el('dialog');
  const close = el('button', { class: 'btn btn-sm btn-ghost', type: 'button', 'aria-label': 'Close' }, 'Close');
  close.addEventListener('click', () => dlg.close());
  const foot = el('div', { class: 'dlg-foot' });
  for (const [label, cls, fn] of buttons) {
    const b = el('button', { class: cls, type: 'button' }, label);
    b.addEventListener('click', async () => {
      b.disabled = true;
      const keepOpen = (await fn()) === false;
      b.disabled = false;
      if (!keepOpen) dlg.close();
    });
    foot.append(b);
  }
  if (buttons.length === 1) foot.prepend(el('span'));
  dlg.append(el('div', { class: 'dlg-head' }, el('h3', {}, title), close), el('div', { class: 'dlg-body' }, bodyNodes), foot);
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  return dlg;
}
