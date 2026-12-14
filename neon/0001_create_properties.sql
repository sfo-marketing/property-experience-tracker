create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  building_name text,
  address text not null,
  lat float8 not null,
  lng float8 not null,
  sale_date date,
  current_number integer,
  list_order integer,
  created_at timestamptz not null default now()
);

create index if not exists properties_list_order_idx on public.properties (list_order);

alter table public.properties enable row level security;

-- Safe to re-run (idempotent). Run once per team's Neon project.
--
-- No auth phase is scoped for this app (see md/property-numbering-app-spec.md) —
-- open policies for the anonymous role. sale_date stays nullable at the DB layer per
-- spec: app-layer validation (src/lib/parsers/validate.ts) is the actual
-- enforcement point for "sale_date required at intake".
grant usage on schema public to anonymous;
grant select, insert, update on public.properties to anonymous;

drop policy if exists "Allow anonymous read" on public.properties;
create policy "Allow anonymous read" on public.properties for select to anonymous using (true);
drop policy if exists "Allow anonymous insert" on public.properties;
create policy "Allow anonymous insert" on public.properties for insert to anonymous with check (true);
drop policy if exists "Allow anonymous update" on public.properties;
create policy "Allow anonymous update" on public.properties for update to anonymous using (true);
