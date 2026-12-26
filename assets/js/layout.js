import { SITE, isConfigured } from './config.js';

// Mobile nav
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
  });
  const close = () => { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.textContent = 'Menu'; };
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); toggle.focus(); } });
}

// Marked-up documents: the pen runs when the page comes into view.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.remove('pre');
      seen.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -30% 0px' });
  document.querySelectorAll('.doc:has(del, .cmt)').forEach((doc) => { doc.classList.add('pre'); seen.observe(doc); });
}

// Copy buttons beside commands and addresses
for (const line of document.querySelectorAll('.copy')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Copy';
  const code = line.querySelector('code');
  button.setAttribute('aria-label', `Copy ${code.textContent}`);
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(code); // clipboard blocked: leave it selected
      button.textContent = 'Selected';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 2000);
  });
  line.append(button);
}

// Footer year
document.querySelectorAll('[data-year]').forEach((n) => { n.textContent = new Date().getFullYear(); });

// Social links in the footer
const social = document.querySelector('[data-social]');
if (social) {
  const links = [['LinkedIn', SITE.linkedin], ['YouTube', SITE.social.youtube], ['TikTok', SITE.social.tiktok],
                 ['Instagram', SITE.social.instagram], ['X', SITE.social.x]].filter(([, u]) => u);
  for (const [label, url] of links) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = url; a.textContent = label; a.rel = 'noopener'; a.target = '_blank';
    li.append(a); social.append(li);
  }
}

// Preview banner while Supabase is not yet connected
if (!isConfigured() && !document.body.dataset.noBanner) {
  const b = document.createElement('div');
  b.className = 'demo-banner';
  b.innerHTML = 'Preview mode: showing sample content. Add your Supabase keys in <code>assets/js/config.js</code> to go live.';
  document.body.prepend(b);
}
