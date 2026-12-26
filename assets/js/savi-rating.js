// Savi's document rating on the Savi page: pick the kind of document, answer the
// questions, and see the same rating Savi gives inside Claude. The rules are in
// savi-rating-rules.js, copied from savi-plugin. Nothing here is sent anywhere.
import { RULES } from './savi-rating-rules.js';
import { el } from './util.js';

const { LEVELS, KIND_IDS, KINDS, CONCERN_IDS, CONCERNS, NOT_ADVICE } = RULES;

// The kind of matter the inquiry form should open on.
const AREA = {
  nda: 'contracts', service_agreement: 'contracts', lease: 'contracts', demand_or_dispute_letter: 'contracts',
  contractor_agreement: 'contracts', advisor_agreement: 'contracts', loan_or_promissory_note: 'contracts',
  ip_registration_or_license: 'contracts', secured_loan_or_guarantee: 'contracts', separation_or_settlement: 'contracts',
  routine_consent: 'corporate', ip_assignment: 'corporate', standard_safe: 'corporate', offer_letter: 'corporate',
  equity_grant: 'corporate', election_83b: 'corporate', formation_documents: 'corporate', convertible_note: 'corporate',
  operating_or_founders_agreement: 'corporate', priced_round: 'corporate', buy_or_sell_business: 'corporate',
  court_or_government_paper: 'other', other: 'other',
};

/** The same rules as rating.ts: start at the kind's level; yes or unsure can only lower it. */
function levelOf(kind, answers, skip = () => false) {
  let level = KINDS[kind].level;
  for (const id of CONCERN_IDS) {
    if (skip(id) || (answers[id] ?? 'unsure') === 'no') continue;
    if (CONCERNS[id].cap < level) level = CONCERNS[id].cap;
  }
  return level;
}

export function rate(kind, answers) {
  const k = KINDS[kind];
  const level = levelOf(kind, answers);
  const why = [kind === 'other'
    ? 'Savi could not place it among the kinds it knows, so a lawyer should look.'
    : `${k.label}: documents of this kind start at ${k.level} of 3.`];
  const pulled = [];
  const fixes = [];
  for (const id of CONCERN_IDS) {
    const answer = answers[id] ?? 'unsure';
    if (answer === 'no') continue;
    const c = CONCERNS[id];
    why.push(answer === 'unsure' ? `Not known yet, so treated as yes: ${c.question}` : c.why);
    if (c.cap < k.level) pulled.push(answer === 'unsure' ? `Not known yet: ${c.question}` : c.why);
    if (c.fix) fixes.push(c.fix);
  }
  const fixed = levelOf(kind, answers, (id) => Boolean(CONCERNS[id].fix));
  return {
    level, why, pulled, ...LEVELS[level], kind: k.label,
    ifFixed: fixed > level ? { level: fixed, label: LEVELS[fixed].label, doThis: fixes } : null,
    check: level === 3 ? k.check ?? null : null,
  };
}

const form = document.getElementById('rate-form');
const out = document.getElementById('rate-result');

if (form && out) {
  const kind = form.elements.kind;
  for (const id of KIND_IDS) kind.append(el('option', { value: id }, KINDS[id].label));
  kind.value = '';

  const list = form.querySelector('[data-questions]');
  CONCERN_IDS.forEach((id, i) => {
    const name = `q-${id}`;
    list.append(el('fieldset', { class: 'rate-q' },
      el('legend', {}, `${i + 1}. ${CONCERNS[id].question}`),
      el('div', { class: 'radio-group' }, ...['no', 'yes', 'unsure'].map((v) =>
        el('label', {}, el('input', { type: 'radio', name, value: v, required: '' }), v === 'unsure' ? 'Not sure' : v[0].toUpperCase() + v.slice(1))))));
  });

  const hint = form.querySelector('[data-kind-hint]');
  kind.addEventListener('change', () => { hint.textContent = kind.value ? `For example: ${KINDS[kind.value].examples}.` : ''; });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const answers = Object.fromEntries(CONCERN_IDS.map((id) => [id, form.elements[`q-${id}`].value]));
    const r = rate(kind.value, answers);
    const actions = r.level === 3
      ? [el('p', {}, r.next)]
      : [el('p', {}, 'Send me a brief with Savi, or use the inquiry form. Either way, I see your rating.'),
         el('div', { class: 'rate-actions' },
           el('a', { class: 'btn btn-sm', href: `work-with-me.html?area=${AREA[kind.value]}`, 'data-carry': '' }, 'Start an inquiry'),
           el('a', { class: 'btn btn-sm btn-ghost', href: '#install' }, 'Install Savi'))];
    const part = (title, items) => items?.length ? [el('h4', {}, title), el('ul', { class: 'rate-why' }, ...items.map((w) => el('li', {}, w)))] : [];
    out.replaceChildren(
      el('div', { class: 'meter', 'data-level': String(r.level) }, el('i'), el('i'), el('i'),
        el('span', {}, `${r.level} of 3: ${r.label}`)),
      el('p', { class: 'rate-meaning' }, r.meaning),
      ...part(r.pulled.length ? 'What pulled it down' : 'Why', r.pulled.length ? r.pulled : r.why.slice(0, 1)),
      ...(r.ifFixed ? part(`What would raise it to ${r.ifFixed.level} of 3, ${r.ifFixed.label}`, r.ifFixed.doThis) : []),
      ...part('Before you use it, check', r.check),
      ...actions,
      el('p', { class: 'fine' }, NOT_ADVICE),
    );
    out.hidden = false;
    out.querySelector('[data-carry]')?.addEventListener('click', () => {
      try {
        sessionStorage.setItem('inquiry-summary',
          `Savi's rating: ${r.level} of 3, ${r.label} (${r.kind}).\n${r.why.map((w) => `- ${w}`).join('\n')}\n\nWhat I need: `);
      } catch { /* storage blocked */ }
    });
    out.focus();
  });

  form.addEventListener('reset', () => { out.hidden = true; hint.textContent = ''; });
}
