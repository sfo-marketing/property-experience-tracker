-- Per-prospect client maps. Created and managed by Admin; served only through the Next.js API.
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  address text not null,
  lat float8 not null,
  lng float8 not null,
  pin_hash text,
  published boolean not null default true,
  last_viewed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.clients enable row level security;

-- The browser no longer talks to Neon. Access is server-side with DATABASE_URL (the owner role),
-- so the anonymous grants and policies from 0001/0002 are removed.
drop policy if exists "Allow anonymous read" on public.properties;
drop policy if exists "Allow anonymous insert" on public.properties;
drop policy if exists "Allow anonymous update" on public.properties;
revoke all on public.properties from anonymous;
revoke all on public.app_settings from anonymous;
revoke all on public.clients from anonymous;
