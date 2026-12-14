import { SITE, isConfigured } from './config.js';

// Mobile nav
const toggle = document.querySelector('.nav-toggle');
const nav = document.getElementById('site-nav');
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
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
