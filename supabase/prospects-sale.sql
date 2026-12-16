-- Selling the demo: one-off Stripe payment + the client's custom domain.
-- Run once in the Supabase SQL editor, after prospects-demo.sql.

-- Price shown on /demo/<slug>/attiva (null = SITE_PRICE_CENTS env default)
alter table prospects add column if not exists price_cents integer check (price_cents is null or price_cents >= 100);

-- Payment
alter table prospects add column if not exists paid_at timestamptz;
alter table prospects add column if not exists amount_paid integer;
alter table prospects add column if not exists stripe_session_id text unique;
alter table prospects add column if not exists customer_name text;
alter table prospects add column if not exists customer_email text;
alter table prospects add column if not exists customer_phone text;

-- Custom domain (apex, lowercase, no www)
alter table prospects add column if not exists domain text unique;
-- own = the client already has it and points the DNS; buy = we register it
alter table prospects add column if not exists domain_mode text check (domain_mode in ('own', 'buy'));
-- to_buy → (bought) → dns (added on Vercel, waiting for DNS) → active | error
alter table prospects add column if not exists domain_status text check (domain_status in ('to_buy', 'dns', 'active', 'error'));
alter table prospects add column if not exists domain_note text;
