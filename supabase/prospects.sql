-- Prospecting: local businesses found on Google Maps (Places API search from
-- the dashboard, or a gosom/google-maps-scraper export imported there).
-- Run once in the Supabase SQL editor. RLS on with no policies: only the
-- service-role key used by the server can touch this table.

create table if not exists prospects (
  id uuid primary key default gen_random_uuid(),
  -- Google place id (or "cid:<n>" / a hash for imports that lack it)
  place_id text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  name text not null,
  category text,
  address text,
  zone text,
  phone text,
  website text,
  -- none = no website, social = only Facebook/Instagram/directory/free builder, site = real site
  site_kind text not null default 'none' check (site_kind in ('none', 'social', 'site')),
  rating numeric(2, 1),
  reviews integer not null default 0,
  maps_url text,
  lat double precision,
  lng double precision,
  business_status text,
  emails text[],
  score integer not null default 0,
  source text not null default 'places',
  query text,

  -- Prospecting pipeline (never overwritten by a new search)
  status text not null default 'new'
    check (status in ('new', 'contacted', 'interested', 'client', 'discarded')),
  notes text,
  contacted_at timestamptz
);

create index if not exists prospects_score_idx on prospects (score desc);
create index if not exists prospects_status_idx on prospects (status);
alter table prospects enable row level security;
