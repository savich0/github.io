# Jonathan G. Savich: personal & practice website

A fast static site with a Supabase back end.

| Page | File | What it does |
|---|---|---|
| Home | `index.html` | Redlined headline, practice areas, latest articles/videos, an envelope that opens into the AI pages, bio, and a one-sentence start to an inquiry |
| Media | `media.html` | Articles and videos with All / Writing / Videos filters and search |
| Law review article | `downstream-of-the-cross.html` | Working draft with its notes beside the text (`article.css`, `article.js`). Listed on Media and Home from `assets/js/hosted-articles.js`. Remove its `noindex` tag when it is final |
| AI Tools | `ai-tools.html` | What is being built with AI: how far along each piece is, the AI-native contracts plan with a clause to try, then tools for clients and for lawyers |
| Savi | `savi.html` | Client tool page: what to ask Savi, a document rating anyone can try, how to install it, and what it sends. Keep it in step with [savi-plugin](https://github.com/savich0/savi-plugin). The rating's rules are `assets/js/savi-rating-rules.js`, copied from savi-plugin's `rating.ts`: change them there and copy them again |
| Drafting Baseline | `drafting-baseline.html` | Pro tool page: how the drafting baseline works (firm drafting rules, objectivity agent) and the supplemental drafting and review tools |
| Work With Me | `work-with-me.html` | Client inquiry form with conflict-check fields and disclaimers. Savi links here, so keep the path |
| Admin | `admin.html` | Private: sign in to post content and read or triage inquiries |

**Why two hosts?** Supabase runs the database, file storage (PDFs) and sign-in, but it
does not serve web pages: its storage returns HTML as plain text. The pages themselves
go on a free static host (Netlify, Cloudflare Pages or Vercel).

---

## 1. Set up Supabase (one time)

1. Create a project at supabase.com (or have Claude create it for you).
2. **SQL Editor** → paste and run `supabase/migrations/20261214000000_site_schema.sql`.
   This creates the tables, the security rules and the `articles` storage bucket.
3. **Authentication → Users → Add user**: create your own login (email + password).
   Then turn **off** public sign-ups (Authentication → Sign In / Providers → "Allow new users to sign up").
4. Make yourself the administrator. In the SQL Editor:
   ```sql
   insert into public.site_admins (user_id)
   select id from auth.users where email = 'YOUR-LOGIN-EMAIL';
   ```
5. **Project Settings → API**: copy the Project URL and the publishable (anon) key into
   `assets/js/config.js`. The publishable key is safe in public code; the security rules
   protect the data. **Never** put the `service_role`/secret key in the site.
6. **Authentication → URL Configuration**: set Site URL to your live domain.

## 2. Publish the pages

GitHub Pages already publishes the `main` branch at savich0.github.io/github.io, so merging to
`main` updates the live site. It does not read the `_headers` file. To move to another host, the
easiest is Netlify. Go to app.netlify.com/drop and drag this whole folder in. Then add
your own domain in Site settings → Domain management. Cloudflare Pages and Vercel
work the same way (no build step; publish directory is the folder root). The `_headers`
file adds security headers on Netlify and Cloudflare.

## 3. Add content

Go to `https://your-domain/admin.html`, sign in, and use the tabs:
- **Articles**: title, journal, citation, date, abstract, topics, PDF upload and/or a publisher/SSRN link.
- **Videos**: paste the video link and choose the platform.
- **AI Tools**: name, who it’s for (client-facing or pro tool for lawyers), summary, status, features (one per line), demo and product links.
- **Profile photo**: the photo inside the ring of thirteen stars on the home page is in `assets/img`. Upload another here to replace it; remove that one and the original comes back.
- **Inquiries**: every form submission, with status (new → contacted → conflict check → engaged/declined/closed) and private notes.

Nothing appears publicly until **Show on the site** is ticked.

Social profile links for the footer go in `assets/js/config.js`.

The home page shows Recent articles and Talks & short videos only once something is published.

## Design notes

- **Colours** are the variables at the top of `assets/css/site.css`: flag blue, red and white, with sky blue for quiet grounds.
- **Headline**: the finished sentence is in `index.html`; the legalese it is cut from is `DRAFT` in `assets/js/home.js`. Change both together. On the first visit of a session the pen strokes through the legalese widen into the stripes of the flag.
- **The flag**: a section with the class `flag` holding one `canton` (the blue block with the text). CSS draws it flat; `assets/js/flag.js` makes it move. `--rows` is the number of stripes, and `grid-template-rows` says how many the canton takes (keep that number odd, so white sits under the blue).
- **Practice folders**: each `sheet` in `index.html` holds its own picture as inline SVG. The foot of a picture runs long on purpose, because the next folder's tab covers it.
- **Two sides.** The law pages are paper, flag and a lawyer. The AI pages (`ai-tools.html`, `savi.html`, `drafting-baseline.html`) load `assets/css/ai.css` after `site.css`, which turns the same parts white, black and signal blue, and have their own header with a way back. On that side a filled square always means a condition is met and an empty one that it is not. Beside a tool it shows how far along the tool is.
- **The envelope** on the home page is drawn open, so it reads without JavaScript. `home.js` seals it, opens it when it comes into view, and on a click its letter grows into the opening of `ai-tools.html`.
- **AI-native contracts** is in very early planning, and the page says so. The Liquidation Event clause and its numbers are made up. Its conditions are in `ai-tools.html` and its logic is `clause()` in `assets/js/ai.js`. Change both together.
- **How far along each tool is** appears on `ai-tools.html` (twice), at the top of `savi.html` and `drafting-baseline.html`, and for the baseline in the home page's law firm folder. Look for the class `stage`.
- **Motion** is the last block of `site.css`. All of it switches off for visitors who ask their device for reduced motion, and the pages read complete without JavaScript.
- **Fonts** are served from `assets/fonts` (Libre Franklin, Geist and Geist Mono, SIL Open Font License; TeX Gyre Schola, GUST Font License), so the site loads nothing from Google.
- The header and footer are repeated in each HTML file. Change one, change them all.

## 4. Email alert for new inquiries (installed)

Every inquiry is saved in Supabase (Admin → Inquiries) **and** emailed to the address in
the private `notification_settings` table. A database trigger calls the `notify-intake`
Edge Function, which sends through Resend.

- It needs one secret, `RESEND_API_KEY` (Supabase → Edge Functions → Secrets).
- Until you verify your own domain in Resend, mail comes from `onboarding@resend.dev`
  and can only go to the email address the Resend account was created with.
- To change the recipient: `update public.notification_settings set notify_email = 'new@address' where id = 1;`
- Replying to the alert email replies to the person who submitted the form.

## Security model (tested)

- Visitors can read only published content, and can **only insert** into the inquiry
  table. They cannot read, change or delete inquiries, or set status or notes.
- Signed-in accounts that are not in `site_admins` get nothing extra.
- Only admins can write content, upload or delete files, and read inquiries.
- The form has a hidden honeypot field and a minimum fill time against spam bots.
  If spam becomes a problem, add Cloudflare Turnstile.
- All database text is rendered as text (never as HTML), and links are limited to http(s).

## Before launch: professional-responsibility checklist

- [ ] Review the footer disclaimer and all copy against Texas Disciplinary Rules of
      Professional Conduct Part VII (Rules 7.01–7.06), including whether the site must be
      filed with the State Bar's Advertising Review Department.
- [ ] If you take clients outside Texas or live in another state, confirm the
      jurisdiction language and that general-practice services avoid unauthorized practice.
- [ ] Confirm your employer allows outside practice, and review how your role and the AI tools
      are described (the tool write-ups are drafts based on your résumé; publish only what
      the firm is comfortable making public).
- [ ] Post only PDFs you hold the rights to (check the journal's author agreement).
- [ ] Replace the practice-area bullets with the services you actually offer.
