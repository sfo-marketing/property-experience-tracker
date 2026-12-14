-- 0002: team-agnostic transactions + shared presentation settings.
-- Safe to re-run (idempotent). Run after 0001, once per team's Neon project.

-- 1) "Sale date" becomes "Transaction date" (already nullable).
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'properties' and column_name = 'sale_date'
  ) then
    alter table public.properties rename column sale_date to transaction_date;
  end if;
end $$;

-- 2) Transaction type: Sale or Lease (nullable so existing rows stay valid).
alter table public.properties add column if not exists type text;
alter table public.properties drop constraint if exists properties_type_check;
alter table public.properties
  add constraint properties_type_check check (type is null or type in ('Sale', 'Lease'));

-- 3) Admin-saved settings, read by the client-facing Presentation View.
--    One row per instance (id = 'default'); the value is a versioned JSON blob.
create table if not exists public.app_settings (
  id text primary key,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

grant select, insert, update on public.app_settings to anonymous;

drop policy if exists "Allow anonymous read settings" on public.app_settings;
create policy "Allow anonymous read settings" on public.app_settings for select to anonymous using (true);
drop policy if exists "Allow anonymous insert settings" on public.app_settings;
create policy "Allow anonymous insert settings" on public.app_settings for insert to anonymous with check (true);
drop policy if exists "Allow anonymous update settings" on public.app_settings;
create policy "Allow anonymous update settings" on public.app_settings for update to anonymous using (true);
