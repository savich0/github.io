// Pro Tools demo: step-through walkthroughs of the Drafting Baseline and the Library Drafter.
// Everything here is made-up sample data. No client, firm or real document appears.
import { el } from './util.js';

// ---------- Small builders ----------
// A passage of document text. Segments: 'text', ['ins', text, ref], ['del', text, ref], ['open', text, ref], ['ai', text, ref], ['flag', text, ref]
function passage(...paras) {
  return el('div', { class: 'demo-doc' }, paras.map((p) => {
    if (typeof p === 'string') return el('p', {}, p);
    if (p.heading) return el('p', { class: 'doc-title' }, p.heading);
    return el('p', {}, p.map((s) => {
      if (typeof s === 'string') return s;
      const [kind, text, ref] = s;
      const tag = kind === 'ins' ? 'ins' : kind === 'del' ? 'del' : 'span';
      return el('span', { class: `seg ${kind}` }, el(tag, {}, text), ref ? el('sup', { class: 'ref' }, String(ref)) : null);
    }));
  }));
}

// Margin comments, as the attorney sees them in Word.
function notes(items) {
  return el('ol', { class: 'demo-notes' }, items.map(([who, text, tone]) =>
    el('li', { class: tone || '' }, el('span', { class: 'who' }, who), el('span', {}, text))));
}

function table(headers, rows) {
  return el('div', { class: 'demo-table-wrap' }, el('table', { class: 'demo-table' },
    el('thead', {}, el('tr', {}, headers.map((h) => el('th', {}, h)))),
    el('tbody', {}, rows.map((r) => el('tr', {}, r.map((c) => el('td', {}, c)))))));
}

const pill = (text, tone) => el('span', { class: `demo-pill ${tone || ''}` }, text);
const say = (...lines) => lines.map((l) => el('p', {}, l));
const box = (label, ...children) => el('div', { class: 'demo-box' }, el('div', { class: 'box-label' }, label), ...children);

// ---------- Demo 1: the Drafting Baseline ----------
const baseline = {
  tab: 'Drafting Baseline',
  title: 'The Drafting Baseline',
  pitch: 'Every time AI writes legal language, the same six steps run, in order, with nothing to type. Here an attorney asks for one new clause in plain chat.',
  request: 'For Northwind Robotics: add a mutual employee non-solicit to Section 7 of the Ridgeline consulting agreement. Twelve months after the engagement ends.',
  steps: [
    {
      name: 'Drafting rules',
      uses: ['rules', 'engine'],
      summary: 'The firm’s drafting rules, and this client’s own rules, are read and followed first.',
      body: () => [
        ...say('A rule is a call the firm has already made on a point a drafter could decide either way. A client rule outranks a firm rule for that client.'),
        table(['Rule', 'What it says', 'Here'], [
          ['Firm 04-2', 'State a restrictive covenant’s period as a fixed number of months, never “a reasonable period”.', pill('Applied', 'ok')],
          ['Firm 04-5', 'Carve out general solicitations, such as job postings, that are not aimed at the other party’s people.', pill('Applied', 'ok')],
          ['Client rule', 'Northwind: covenants with vendors and consultants are mutual.', pill('Applied', 'ok')],
        ]),
      ],
    },
    {
      name: 'Client context',
      uses: ['client', 'engine'],
      summary: 'Only because the wording needs it: the client’s memory and document index are read.',
      body: () => [
        ...say('The request names a client and needs language the client may already use, so the tool looks at what the client has signed before writing anything new.'),
        box('Client memory (context, never a source)', el('p', {}, 'Aug 12, 2026: Northwind agreed to mutual non-solicits with service providers.')),
        box('Document index hit', el('p', {}, 'Northwind / Atlas Labs Services Agreement, executed Nov 3, 2025. Topics: non-solicitation (§8), confidentiality, IP.'),
          el('p', { class: 'muted small' }, 'The index only finds the document. Every value and every word is read from the document itself.')),
      ],
    },
    {
      name: 'The look',
      uses: ['client', 'library', 'engine'],
      summary: 'Library forms, the client’s own documents, model documents and the law, weighed with no fixed priority.',
      body: () => [
        table(['Where it looked', 'What it found', 'Used'], [
          ['Firm reference library', 'Consulting Agreement form §9: one-way, protects the client only', pill('Not taken: one-way', 'muted')],
          ['Client’s own documents', 'Atlas Labs Services Agreement §8: mutual, with a general-solicitation carve-out', pill('Taken as the base text', 'ok')],
          ['Model documents', 'A published model consulting agreement: same structure', pill('Consistent, not needed', 'muted')],
          ['Authority', 'Enforceability of employee non-solicits under the governing law', pill('Flagged to verify', 'warn')],
        ]),
        ...say('Taking the client’s own signed language means the new clause reads like the rest of the client’s paper.'),
      ],
    },
    {
      name: 'Firm tone',
      uses: ['rules', 'engine'],
      summary: 'Only the words no source supplies are written by AI, and they are written in the firm’s voice.',
      body: () => [
        ...say('Most of the clause comes word for word from the Atlas Labs agreement. Two short pieces had to be written to fit this agreement’s defined terms and numbering. Those, and only those, are AI-drafted.'),
        passage([
          '7.4 Non-Solicitation. During the Engagement and for eighteen (18) months after it ends, neither Party will, directly or indirectly, solicit for employment any Personnel of the other Party ',
          ['ai', 'with whom it had contact in connection with the Services', null],
          '. ',
          ['ai', 'This Section 7.4', null],
          ' does not restrict general solicitations, such as job postings, that are not directed at the other Party’s Personnel.',
        ]),
        el('p', { class: 'legend' }, el('span', { class: 'seg ai' }, el('span', {}, 'Highlighted')), ' text is AI-drafted, firm tone. Everything else is the client’s own executed language.'),
      ],
    },
    {
      name: 'Objectivity agent',
      uses: ['agent'],
      summary: 'A separate reviewer that did not write the text reads it cold against the request.',
      body: () => [
        ...say('The agent gets only the document and what the attorney asked for: no library, no sources, no style guide. That is the point. It has nothing to lean toward.'),
        box('Finding 1: against the request',
          el('p', {}, 'The request says twelve months. The clause still says “eighteen (18) months”, carried over from the Atlas Labs agreement.'),
          el('p', {}, pill('Fixed', 'ok'), ' The agent’s wording goes in as a tracked change the attorney can reject.')),
        box('Finding 2: does not work as written',
          el('p', {}, '“Personnel” is capitalized but this agreement never defines it.'),
          el('p', {}, pill('Flagged', 'warn'), ' Left for the attorney, as a comment.')),
      ],
    },
    {
      name: 'Source tags',
      uses: ['output'],
      summary: 'Every passage says where it came from, so the attorney can check it in seconds.',
      output: true,
      body: () => [
        passage([
          ['mark', '7.4 Non-Solicitation.', 1],
          ' During the Engagement and for ',
          ['del', 'eighteen (18)', null],
          ['ins', 'twelve (12)', 2],
          ' months after it ends, neither Party will, directly or indirectly, solicit for employment any ',
          ['flag', 'Personnel', 3],
          ' of the other Party ',
          ['ai', 'with whom it had contact in connection with the Services', 4],
          '. This Section 7.4 does not restrict general solicitations, such as job postings, that are not directed at the other Party’s Personnel.',
        ]),
        notes([
          ['Source', 'Client doc: Northwind / Atlas Labs Services Agreement §8'],
          ['Objectivity Agent', 'The request asked for twelve months; the text carried eighteen from the source agreement.', 'agent'],
          ['Objectivity Agent – Flag', '“Personnel” is not defined in this agreement. Define it in Section 1 or use “employees”. (AI-suggested – verify)', 'flag'],
          ['Source', 'AI-drafted, firm tone – verify', 'ai'],
        ]),
        box('In chat, with the file', el('p', {}, 'Added Section 7.4 from Northwind’s own Atlas Labs agreement, made mutual and set at twelve months. Objectivity agent: ran, 1 change, 1 flag. Before it goes out: confirm non-solicit enforceability under the governing law.')),
      ],
    },
  ],
};

// ---------- Demo 2: the Library Drafter ----------
const MODES = {
  asis: { name: 'Library As-Is', sub: 'Client-fitted', blurb: 'The form, unrevised, with the client’s details written in. Fastest, but it says nothing about the pilot software.' },
  minimal: { name: 'Minimal-Change', sub: 'Surgical', blurb: 'The form edited word by word. One sentence the form lacks, on software, is taken from another library form.' },
  tailored: { name: 'Tailored', sub: 'Gated', blurb: 'Sections rewritten freely to fit the deal. Offered only when asked for, or when both other options would be badly wrong.' },
};

const drafter = {
  tab: 'Library Drafter',
  title: 'The Library Drafter',
  pitch: 'A whole document, built from the firm’s own forms and the client’s own paper. The attorney sees every option before a word is written.',
  request: '/draft a mutual NDA for Northwind Robotics with Harbor Analytics LLC, for a pilot of Harbor’s fleet-analytics software. Two-year term.',
  mode: 'minimal',
  steps: [
    {
      name: 'Pick the base',
      uses: ['client', 'library', 'engine'],
      summary: 'The tool settles which document to build from, in a fixed order.',
      body: () => [
        el('ol', { class: 'demo-order' },
          el('li', {}, 'A document the attorney uploaded or linked ', pill('None', 'muted')),
          el('li', {}, 'A document the attorney named ', pill('None', 'muted')),
          el('li', {}, 'The client’s own executed NDA ', pill('Northwind has none on file', 'muted')),
          el('li', {}, 'The best-matching library form ', pill('Mutual Nondisclosure Agreement – Form', 'ok'))),
        ...say('Nothing to ask: one base fits. If the client’s own NDA and a library form had competed, it would ask one question, with its recommendation first.'),
      ],
    },
    {
      name: 'Ground it',
      uses: ['client', 'engine'],
      summary: 'Every deal value is pulled from a document and cited. Nothing is guessed.',
      body: () => [
        table(['Value', 'Filled with', 'From'], [
          ['Client', 'Northwind Robotics, Inc., a Delaware corporation', 'Client doc: Certificate of Incorporation, Art. I'],
          ['Client signatory', 'Dana Whitfield, Chief Executive Officer', 'Client doc: Board Consent (Mar 2026) §2'],
          ['Counterparty', 'Harbor Analytics LLC, a Michigan limited liability company', el('span', {}, 'Upload: Harbor term sheet ', pill('Not executed, verify', 'warn'))],
          ['Purpose', 'Evaluating a pilot of Harbor’s fleet-analytics software', 'The request'],
          ['Term', 'Two (2) years', 'The request'],
          ['Harbor notice address', '[•]', pill('Open item: in no document', 'warn')],
        ]),
      ],
    },
    {
      name: 'Choose how to build it',
      uses: ['client', 'library', 'rules', 'engine'],
      summary: 'The selection screen. Nothing is written until the attorney presses Generate on a card.',
      chooser: true,
      body: (state, rerender) => [
        el('div', { class: 'mode-cards', role: 'group', 'aria-label': 'How to build the draft' },
          Object.entries(MODES).map(([key, m]) => {
            const gated = key === 'tailored' && !state.tailoredAsked;
            const card = el('div', { class: `mode-card${state.mode === key ? ' picked' : ''}${gated ? ' gated' : ''}` },
              el('div', { class: 'mode-top' }, el('h4', {}, m.name), key === 'minimal' ? pill('Recommended', 'ok') : el('span', { class: 'mode-sub' }, m.sub)),
              el('p', {}, m.blurb),
              key === 'minimal' && el('p', { class: 'why' }, 'Why: the pilot puts Harbor’s software in Northwind’s hands, and the form has no sentence on software.'),
              gated
                ? el('button', { class: 'btn btn-sm btn-ghost', type: 'button', onclick: () => { state.tailoredAsked = true; rerender(); } }, 'Ask for Tailored')
                : el('button', { class: 'btn btn-sm', type: 'button', 'aria-pressed': String(state.mode === key), onclick: () => { state.mode = key; rerender(); } }, state.mode === key ? 'Picked' : 'Pick this'));
            return card;
          })),
        el('div', { class: 'grid grid-2 demo-callouts' },
          box('Open item', el('p', {}, 'Harbor’s notice address: left as [•] with a comment.')),
          box('Lawyer’s call (flagged, not changed)', el('p', {}, 'Governing law: the form says Texas; Northwind’s documents use Delaware.'))),
      ],
    },
    {
      name: 'The draft',
      uses: ['output'],
      summary: 'The picked option, and nothing else, as a Word file: every edit tracked, every source tagged.',
      output: true,
      body: (state) => {
        const m = state.mode;
        const paras = [
          { heading: 'MUTUAL NONDISCLOSURE AGREEMENT' },
          ['This Mutual Nondisclosure Agreement is entered into as of [•] by ', ['ins', 'Northwind Robotics, Inc., a Delaware corporation', 1], ' (“Northwind”) and ', ['ins', 'Harbor Analytics LLC, a Michigan limited liability company', 2], ' (“Harbor”).'],
          ['1. Purpose. Each Party may disclose Confidential Information to the other solely in connection with ', ['ins', 'evaluating a pilot of Harbor’s fleet-analytics software', null], ' (the “Purpose”).'],
        ];
        const items = [
          ['Source', 'Client doc: Certificate of Incorporation, Art. I'],
          ['Source', 'Upload: Harbor term sheet – not executed, verify', 'flag'],
        ];
        if (m === 'minimal') {
          paras.push(['3. Use. The Receiving Party will use Confidential Information only for the Purpose. ', ['ins', 'The Receiving Party will not reverse engineer, decompile or disassemble any software provided as Confidential Information.', 3]]);
          items.push(['Source', 'Library: Software Evaluation Agreement – Form §4']);
        } else if (m === 'tailored') {
          paras.push(['3. Use of the Pilot Software. ', ['ins', 'Harbor grants Northwind a limited, non-transferable right to use the pilot software during the Term solely for the Purpose. Northwind will not reverse engineer, decompile or disassemble it, and will return or delete it when the pilot ends.', 3]]);
          items.push(['Source', 'AI-drafted, based on Mutual NDA form §3 – verify', 'ai']);
        } else {
          paras.push(['3. Use. The Receiving Party will use Confidential Information only for the Purpose.']);
        }
        paras.push(
          ['9. Term. This Agreement remains in effect for ', ['del', '[one/two/three]', null], ['ins', 'two (2)', null], ' years from the date above.'],
          ['11. Notices. To Harbor at: ', ['open', '[•]', items.length + 1]],
          ['12. Governing Law. This Agreement is governed by the laws of the State of ', ['flag', 'Texas', items.length + 2], '.'],
        );
        items.push(
          ['Open Item', 'Harbor’s notice address is in no document. Ask Harbor or the deal team.', 'flag'],
          ['Flag: lawyer’s call', 'The form says Texas; Northwind’s own documents use Delaware. Left unchanged for you to decide. (AI-suggested – verify)', 'flag'],
        );
        return [
          el('p', { class: 'muted small' }, `Showing the ${MODES[m].name} draft. Go back a step to pick another option.`),
          passage(...paras),
          notes(items),
          el('p', { class: 'legend' }, 'Values the attorney typed in and text unchanged from the form carry no comment; they are recorded in a hidden source log instead.'),
        ];
      },
    },
    {
      name: 'Delivery',
      uses: ['output'],
      summary: 'A plain-words note with the file, so the attorney knows exactly what to check.',
      body: (state) => {
        const m = state.mode;
        const lines = [
          'Base: Mutual Nondisclosure Agreement – Form (library). Northwind has no NDA of its own on file.',
          `Option: ${MODES[m].name}${m === 'minimal' ? ', the recommended one' : ''}.`,
          'Sources: Northwind’s Certificate of Incorporation; Board Consent (Mar 2026); Harbor term sheet, not executed, verify.',
          m === 'minimal' ? 'Added one sentence on software from the library’s Software Evaluation Agreement form.' : null,
          'Open items: Harbor’s notice address. Lawyer’s call: governing law.',
          m === 'tailored'
            ? 'Objectivity agent: ran on the rewritten Section 3, no changes needed.'
            : 'Objectivity agent: not due. Every word came from a form or a client document.',
          'Clear the tool’s comments before anything leaves the firm.',
        ].filter(Boolean);
        return [box('Delivery note', el('ul', {}, lines.map((l) => el('li', {}, l)))),
          ...say('One line at the end offers to rebuild in another option or from a different base.')];
      },
    },
  ],
};

// ---------- Stepper ----------
function mountDemo(root) {
  const demos = { baseline, drafter };
  const state = { demo: 'baseline', step: 0, mode: drafter.mode, tailoredAsked: false };
  const tabs = root.querySelector('[data-demo-tabs]');
  const stage = root.querySelector('[data-demo-stage]');

  // Light up the diagram's sources and stages that the current step draws on.
  const flow = root.querySelector('[data-flow]');
  function lightFlow(keys) {
    if (!flow) return;
    flow.classList.toggle('has-lit', keys.length > 0);
    flow.querySelectorAll('[data-node]').forEach((n) => n.classList.toggle('lit', keys.includes(n.dataset.node)));
  }

  function renderTabs() {
    tabs.replaceChildren(...Object.entries(demos).map(([key, d]) =>
      el('button', {
        type: 'button', role: 'tab', 'aria-selected': String(state.demo === key), id: `demo-tab-${key}`,
        'aria-controls': 'demo-stage',
        onclick: () => { state.demo = key; state.step = 0; render(true); },
      }, d.tab)));
  }

  function render(focusStage) {
    renderTabs();
    const d = demos[state.demo];
    const step = d.steps[state.step];
    const last = d.steps.length - 1;
    stage.setAttribute('aria-labelledby', `demo-tab-${state.demo}`);
    stage.replaceChildren(
      el('div', { class: 'demo-intro' },
        el('h3', {}, d.title),
        el('p', { class: 'muted' }, d.pitch),
        el('div', { class: 'demo-request' }, el('span', { class: 'box-label' }, 'The attorney asks'), el('p', {}, d.request))),
      el('ol', { class: 'demo-steps' }, d.steps.map((s, i) =>
        el('li', {}, el('button', {
          type: 'button', class: i < state.step ? 'done' : '', 'aria-current': i === state.step ? 'step' : null,
          onclick: () => { state.step = i; render(true); },
        }, el('span', { class: 'n' }, String(i + 1)), el('span', { class: 'lbl' }, s.name))))),
      el('div', { class: 'demo-panel', tabindex: '-1' },
        el('div', { class: 'panel-head' },
          el('span', { class: 'eyebrow' }, step.output ? 'Output' : `Step ${state.step + 1} of ${d.steps.length}`),
          el('h4', {}, step.name),
          el('p', { class: 'lede-sm' }, step.summary)),
        ...[].concat(step.body(state, () => render())).filter(Boolean),
        el('div', { class: 'demo-nav' },
          el('button', { type: 'button', class: 'btn btn-sm btn-ghost', disabled: state.step === 0 || null, onclick: () => { state.step -= 1; render(true); } }, '← Back'),
          state.step < last
            ? el('button', { type: 'button', class: 'btn btn-sm', onclick: () => { state.step += 1; render(true); } }, step.chooser ? 'Generate →' : 'Next →')
            : el('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { state.demo = state.demo === 'baseline' ? 'drafter' : 'baseline'; state.step = 0; render(true); } },
              state.demo === 'baseline' ? 'See the Library Drafter →' : 'See the Drafting Baseline →'))));
    if (focusStage) state.touched = true; // the diagram stays fully lit until a visitor starts stepping
    lightFlow(state.touched ? step.uses || [] : []);
    if (focusStage) stage.querySelector('.demo-panel')?.focus({ preventScroll: true });
  }

  render();
}

document.querySelectorAll('[data-pro-demo]').forEach(mountDemo);
