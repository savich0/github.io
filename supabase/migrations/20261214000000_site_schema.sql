-- =====================================================================
-- Savich personal / practice site: schema, security, and storage
-- Tables:
--   site_admins         who may manage content and read inquiries
--   articles            law review articles and other writing
--   videos              links to social media videos
--   ai_tools            legal AI plugin showcase
--   intake_submissions  client inquiry form (write-only for the public)
-- =====================================================================

-- ---------- Admins --------------------------------------------------
create table public.site_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.site_admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.site_admins where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create policy "Admins can see the admin list"
  on public.site_admins for select to authenticated
  using ((select public.is_admin()));

-- ---------- Shared trigger ------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- Articles ------------------------------------------------
create table public.articles (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 300),
  publication  text,            -- e.g. "Thomas M. Cooley Law Review"
  citation     text,            -- e.g. "41 T.M. Cooley L. Rev. 123 (2026)"
  published_on date,
  abstract     text,
  pdf_path     text,            -- object path inside the "articles" storage bucket
  external_url text check (external_url is null or external_url ~* '^https?://'),
  tags         text[] not null default '{}',
  is_published boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- Videos --------------------------------------------------
create table public.videos (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 1 and 300),
  platform      text not null default 'youtube'
                check (platform in ('youtube','tiktok','instagram','linkedin','x','other')),
  url           text not null check (url ~* '^https?://'),
  description   text,
  thumbnail_url text check (thumbnail_url is null or thumbnail_url ~* '^https?://'),
  published_on  date,
  tags          text[] not null default '{}',
  is_published  boolean not null default false,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------- AI tools ------------------------------------------------
create table public.ai_tools (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 200),
  tagline      text,
  description  text,
  features     text[] not null default '{}',
  status       text not null default 'in_development'
               check (status in ('available','beta','in_development','case_study')),
  link_url     text check (link_url is null or link_url ~* '^https?://'),
  demo_url     text check (demo_url is null or demo_url ~* '^https?://'),
  is_published boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger articles_touch before update on public.articles
  for each row execute function public.touch_updated_at();
create trigger videos_touch before update on public.videos
  for each row execute function public.touch_updated_at();
create trigger ai_tools_touch before update on public.ai_tools
  for each row execute function public.touch_updated_at();

-- Content: the public reads published rows; admins do everything.
alter table public.articles enable row level security;
alter table public.videos   enable row level security;
alter table public.ai_tools enable row level security;

create policy "Public reads published articles" on public.articles
  for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "Admins manage articles" on public.articles
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Public reads published videos" on public.videos
  for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "Admins manage videos" on public.videos
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Public reads published tools" on public.ai_tools
  for select to anon, authenticated
  using (is_published or (select public.is_admin()));
create policy "Admins manage tools" on public.ai_tools
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- Client intake -------------------------------------------
create table public.intake_submissions (
  id                     uuid primary key default gen_random_uuid(),
  created_at             timestamptz not null default now(),
  full_name              text not null check (char_length(full_name) between 2 and 200),
  email                  text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  phone                  text check (phone is null or char_length(phone) <= 40),
  client_type            text not null check (client_type in ('individual','business')),
  organization           text check (organization is null or char_length(organization) <= 200),
  jurisdiction           text not null check (char_length(jurisdiction) between 2 and 100),
  practice_area          text not null check (practice_area in
                           ('corporate','contracts','general','ai_governance','other')),
  other_parties          text check (other_parties is null or char_length(other_parties) <= 1000),
  timeline               text check (timeline is null or timeline in
                           ('urgent','weeks','months','exploring')),
  summary                text not null check (char_length(summary) between 10 and 3000),
  referral_source        text check (referral_source is null or char_length(referral_source) <= 200),
  acknowledged_no_relationship boolean not null check (acknowledged_no_relationship),
  -- admin-only fields
  status                 text not null default 'new'
                         check (status in ('new','contacted','conflict_check','engaged','declined','closed')),
  admin_notes            text
);
create index intake_submissions_created_idx on public.intake_submissions (created_at desc);
alter table public.intake_submissions enable row level security;

-- The public may only INSERT, and only the client-facing columns.
-- Nobody but an admin can read, change or delete a submission.
revoke all on public.intake_submissions from anon, authenticated;
grant insert (full_name, email, phone, client_type, organization, jurisdiction,
              practice_area, other_parties, timeline, summary, referral_source,
              acknowledged_no_relationship)
  on public.intake_submissions to anon, authenticated;
grant select, update, delete on public.intake_submissions to authenticated;

create policy "Anyone can submit an inquiry" on public.intake_submissions
  for insert to anon, authenticated
  with check (status = 'new' and admin_notes is null);
create policy "Admins read inquiries" on public.intake_submissions
  for select to authenticated using ((select public.is_admin()));
create policy "Admins update inquiries" on public.intake_submissions
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins delete inquiries" on public.intake_submissions
  for delete to authenticated using ((select public.is_admin()));

-- ---------- Storage: article PDFs and images -------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('articles', 'articles', true, 26214400,
        array['application/pdf','image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

create policy "Admins upload site files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'articles' and (select public.is_admin()));
create policy "Admins update site files" on storage.objects
  for update to authenticated
  using (bucket_id = 'articles' and (select public.is_admin()));
create policy "Admins delete site files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'articles' and (select public.is_admin()));
create policy "Admins list site files" on storage.objects
  for select to authenticated
  using (bucket_id = 'articles' and (select public.is_admin()));

-- (applied separately as later migrations on the live project)
-- profile_photo_and_inquiry_alerts: site_profile, notification_settings,
--   intake_submissions.notified_at, intake_notify trigger -> notify-intake function
alter table public.ai_tools
  add column if not exists audience text not null default 'lawyer'
  check (audience in ('client', 'lawyer'));
-- add_constitutional_practice_area
alter table public.intake_submissions drop constraint if exists intake_submissions_practice_area_check;
alter table public.intake_submissions add constraint intake_submissions_practice_area_check
  check (practice_area in ('corporate','constitutional','contracts','general','ai_governance','other'));
