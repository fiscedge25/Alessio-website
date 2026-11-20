-- Demo sites for prospects: a ready-made preview page at /demo/<slug>.
-- Run once in the Supabase SQL editor, after prospects.sql.

alter table prospects add column if not exists demo_slug text unique;
-- { tagline, intro, about, services: [{ title, text }], highlights: [], cta, ai }
alter table prospects add column if not exists demo jsonb;
alter table prospects add column if not exists demo_created_at timestamptz;
alter table prospects add column if not exists demo_views integer not null default 0;
alter table prospects add column if not exists demo_last_view_at timestamptz;

-- Atomic view counter, called by the public demo page.
create or replace function increment_demo_view(p_slug text)
returns void
language sql
security definer
set search_path = public
as $$
  update prospects
     set demo_views = demo_views + 1,
         demo_last_view_at = now()
   where demo_slug = p_slug;
$$;
revoke all on function increment_demo_view(text) from public, anon, authenticated;
