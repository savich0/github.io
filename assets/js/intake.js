import { isConfigured } from './config.js';
import { getClient } from './supabase-client.js';
import { el } from './util.js';

const form = document.getElementById('intake-form');
const status = document.getElementById('form-status');
const loadedAt = Date.now();

const val = (name) => {
  const v = form.elements[name]?.value?.trim();
  return v ? v : null;
};

// Carry over what the visitor already told us: the matter type from the link,
// and the name from the home page (kept out of the address).
const area = new URLSearchParams(location.search).get('area');
if (area && [...form.elements.practice_area.options].some((o) => o.value === area)) form.elements.practice_area.value = area;
try {
  const name = sessionStorage.getItem('inquiry-name');
  if (name) form.elements.full_name.value = name;
  // Savi's rating, from the Savi page, so it arrives with the inquiry.
  const rated = sessionStorage.getItem('inquiry-summary');
  if (rated && !form.elements.summary.value) form.elements.summary.value = rated;
  sessionStorage.removeItem('inquiry-summary');
} catch { /* storage blocked */ }

// Show/hide the organization field depending on client type
form.querySelectorAll('input[name="client_type"]').forEach((r) =>
  r.addEventListener('change', () => {
    form.querySelector('[data-org]').hidden = form.elements.client_type.value !== 'business';
  }));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  status.className = 'form-status';
  status.textContent = '';
  if (!form.reportValidity()) return;

  // Spam traps: a hidden field people never fill, and a too-fast submit.
  if (form.elements.website.value || Date.now() - loadedAt < 3000) {
    showSuccess();
    return;
  }

  const row = {
    full_name: val('full_name'),
    email: val('email'),
    phone: val('phone'),
    client_type: form.elements.client_type.value,
    organization: form.elements.client_type.value === 'business' ? val('organization') : null,
    jurisdiction: val('jurisdiction'),
    practice_area: val('practice_area'),
    other_parties: val('other_parties'),
    timeline: val('timeline'),
    summary: val('summary'),
    referral_source: val('referral_source'),
    acknowledged_no_relationship: form.elements.acknowledged.checked,
  };

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Sending…';
  try {
    if (isConfigured()) {
      const sb = await getClient();
      const { error } = await sb.from('intake_submissions').insert(row);
      if (error) throw error;
    }
    showSuccess();
  } catch (err) {
    console.error(err);
    status.className = 'form-status error';
    status.textContent = 'Something went wrong sending your inquiry. Please try again, or reach out on LinkedIn.';
    button.disabled = false;
    button.textContent = 'Send inquiry';
  }
});

function showSuccess() {
  const preview = !isConfigured();
  form.replaceChildren(el('div', { class: 'form-success' },
    el('h3', {}, 'Thank you. Your inquiry was received.'),
    el('p', { class: 'muted' }, 'I review every inquiry personally and will reply, usually within two business days, after a conflict check. Please don’t send documents or confidential details until we’ve spoken.'),
    preview && el('p', { class: 'hint' }, '(Preview mode: nothing was saved.)')));
  try { sessionStorage.removeItem('inquiry-name'); } catch { /* storage blocked */ }
  form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
}
