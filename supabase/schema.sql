-- Run this in your Supabase Project -> SQL Editor

create table if not exists public.listings (
  id text primary key,
  brand text not null,
  model text not null,
  storage text not null default '128 GB',
  ram text not null default '4 GB',
  price_etb integer not null,
  previous_price_etb integer,
  negotiable boolean not null default false,
  trade_in_accepted boolean not null default false,
  status text not null default 'available',
  condition_summary text not null default 'Original Display',
  condition_checks jsonb not null default '{}'::jsonb,
  battery_health text not null default '',
  color text not null default '',
  neighborhood text not null default 'Adama',
  description text not null default '',
  contact_phone text not null default '0981898606',
  contact_telegram text not null default '@yikuneni_19_21',
  images jsonb not null default '[]'::jsonb,
  seller_name text not null default 'Direct Stock',
  seller_phone text not null default '0981898606',
  commission_etb integer not null default 0,
  telegram_message_id bigint,
  views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.listings add column if not exists previous_price_etb integer;

create table if not exists public.submissions (
  id text primary key,
  brand text not null,
  model text not null,
  storage text not null default '128 GB',
  ram text not null default '4 GB',
  asking_price_etb integer not null,
  negotiable boolean not null default false,
  trade_in_accepted boolean not null default false,
  condition_summary text not null default 'Original Display',
  condition_checks jsonb not null default '{}'::jsonb,
  battery_health text not null default '',
  color text not null default '',
  neighborhood text not null default 'Adama',
  description text not null default '',
  seller_name text not null,
  seller_phone text not null,
  seller_telegram text not null default '',
  images jsonb not null default '[]'::jsonb,
  status text not null default 'pending',
  admin_note text not null default '',
  published_listing_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.hold_requests (
  id text primary key,
  listing_id text not null,
  listing_model text not null,
  buyer_name text not null,
  buyer_phone text not null,
  note text not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.buyer_requests (
  id text primary key,
  buyer_name text not null,
  contact text not null,
  desired_model text not null,
  max_budget_etb integer not null,
  notes text not null default '',
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- Enable RLS on all tables
alter table public.listings enable row level security;
alter table public.submissions enable row level security;
alter table public.hold_requests enable row level security;
alter table public.buyer_requests enable row level security;

-- Ensure backend service_role has table access while RLS remains enabled
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.listings to service_role;
grant select, insert, update, delete on table public.submissions to service_role;
grant select, insert, update, delete on table public.hold_requests to service_role;
grant select, insert, update, delete on table public.buyer_requests to service_role;

-- Public storage bucket for phone photos
insert into storage.buckets (id, name, public)
values ('phone-photos', 'phone-photos', true)
on conflict (id) do nothing;
