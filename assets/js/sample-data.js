// PREVIEW ONLY: shown while config.js has no Supabase keys.
// Replace by adding real entries in the admin panel (admin.html).
export const SAMPLE = {
  articles: [
    {
      id: 's1', title: 'Supervising the Machine: Rule 5.3 and the Delegation of Drafting to Generative AI',
      publication: 'Sample entry — your law review', citation: 'Vol. __, No. __ (2026)', published_on: '2026-10-01',
      abstract: 'Placeholder abstract. Replace with your article’s abstract from the admin panel and attach the PDF or a link to the publisher.',
      tags: ['Legal Ethics', 'AI'], pdf_path: null, external_url: null,
    },
    {
      id: 's2', title: 'Disclosure Schedules at Scale: Automating Representation-Driven Diligence in Venture Financings',
      publication: 'Sample entry — your journal', citation: '(forthcoming)', published_on: '2026-06-01',
      abstract: 'Placeholder abstract. Each entry can carry a citation, an abstract, topic tags, an uploaded PDF and an external link.',
      tags: ['Venture Capital', 'Diligence'], pdf_path: null, external_url: null,
    },
    {
      id: 's3', title: 'ABA Formal Opinion 512 in Practice: Building a Firm AI Use Policy',
      publication: 'Sample entry — bar journal or blog', citation: '', published_on: '2026-03-01',
      abstract: 'Placeholder abstract. Shorter pieces, bar journal columns and essays can live here too.',
      tags: ['Legal Ethics', 'Policy'], pdf_path: null, external_url: null,
    },
  ],
  videos: [
    { id: 'v1', title: 'Building AI Inside a Law Firm (guest lecture)', platform: 'youtube', url: 'https://www.youtube.com/', description: 'Sample entry. Paste a YouTube link and it plays right on the page.', published_on: '2026-10-15' },
    { id: 'v2', title: 'What founders get wrong about SAFEs', platform: 'tiktok', url: 'https://www.tiktok.com/', description: 'Sample entry. TikTok, Instagram, LinkedIn and X links open on the platform.', published_on: '2026-09-02' },
    { id: 'v3', title: 'LLC or C-Corp? A 60-second primer', platform: 'linkedin', url: 'https://www.linkedin.com/', description: 'Sample entry. Add a thumbnail URL for a custom cover image.', published_on: '2026-08-20' },
  ],
  ai_tools: [
    {
      id: 't1', name: 'Disclosure Review Assistant', status: 'case_study', audience: 'lawyer',
      tagline: 'Audits client agreements against SPA representations and drafts disclosure schedules.',
      description: 'Sample entry drawn from your résumé. Edit the description to say what you are comfortable sharing publicly.',
      features: ['Routes findings to the matching rep section', 'Builds a master contracts table', 'Attorney approval before anything is filed'],
    },
    {
      id: 't2', name: 'AI Ethics Compliance Layer', status: 'case_study', audience: 'lawyer',
      tagline: 'Enforces a firm’s AI use policy inside every drafting tool.',
      description: 'Sample entry. Grounded in Rules 1.1, 1.6 and 2.1 and ABA Formal Opinion 512.',
      features: ['Confidentiality and client-consent checks', 'Source-tags every AI-generated passage', 'Verification gate for attorney review'],
    },
    {
      id: 't3', name: 'Precedent-Grounded Drafter', status: 'in_development', audience: 'lawyer',
      tagline: 'Drafts from a firm’s own precedent library, with every passage traceable.',
      description: 'Sample entry. Link to a demo video, a repository or a product page.',
      features: ['Three grounded drafting options', 'Tracked changes and provenance comments', 'Works from the firm’s forms'],
    },
    {
      id: 't4', name: 'Founder Formation Guide', status: 'in_development', audience: 'client',
      tagline: 'Walks a founder through entity choice and gathers what counsel needs.',
      description: 'Sample client-facing entry. Mark a tool “Client-facing” in the admin panel to list it here.',
      features: ['Plain-English questions', 'Organized summary for your attorney', 'No legal advice without review'],
    },
  ],
};
