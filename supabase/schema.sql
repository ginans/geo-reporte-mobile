-- Esquema de base de datos para GeoReporte en Supabase (PostgreSQL + RLS)
-- Ejecutar en el SQL Editor del proyecto Supabase.

create extension if not exists pgcrypto;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 5),
  description text not null check (char_length(trim(description)) >= 10),
  category text not null check (
    category in ('pothole', 'streetlight', 'dumping', 'signage', 'water_leak', 'other')
  ),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'pending' check (status in ('pending', 'in_review', 'resolved')),
  photo_data_url text,
  latitude double precision,
  longitude double precision,
  accuracy_meters double precision,
  address text,
  commune text,
  weather_temp_c double precision,
  weather_condition text,
  weather_code integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_user_created_at
  on public.reports (user_id, created_at desc);

create index if not exists idx_reports_user_status
  on public.reports (user_id, status);

create or replace function public.handle_reports_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_reports_updated_at on public.reports;
create trigger set_reports_updated_at
  before update on public.reports
  for each row
  execute function public.handle_reports_updated_at();

alter table public.reports enable row level security;

drop policy if exists "reports_select_own" on public.reports;
drop policy if exists "reports_select" on public.reports;
create policy "reports_select_own"
  on public.reports
  for select
  using (auth.uid() = user_id);

drop policy if exists "reports_insert_own" on public.reports;
drop policy if exists "reports_insert" on public.reports;
create policy "reports_insert_own"
  on public.reports
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "reports_update_own" on public.reports;
drop policy if exists "reports_update" on public.reports;
create policy "reports_update_own"
  on public.reports
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "reports_delete_own" on public.reports;
drop policy if exists "reports_delete" on public.reports;
create policy "reports_delete_own"
  on public.reports
  for delete
  using (auth.uid() = user_id);
