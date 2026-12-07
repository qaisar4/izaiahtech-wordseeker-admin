-- Did you know? facts for an existing Word Seeker database.
-- Run this in the Supabase SQL editor. Fresh installs can use content.sql instead.

create or replace function public.is_staff()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  allowed boolean;
begin
  if to_regclass('public.admin_profiles') is null then
    return coalesce(auth.jwt() -> 'user_metadata' ->> 'role', '') in ('admin', 'editor');
  end if;

  execute
    'select exists (select 1 from public.admin_profiles where id = auth.uid())'
    into allowed;
  return coalesce(allowed, false);
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.facts (
  id text primary key,
  kind text not null check (kind in ('did_you_know', 'faith_fact')),
  category text not null check (category in (
    'bible_facts',
    'beliefs',
    'history',
    'traditions',
    'characters',
    'symbols',
    'festivals'
  )),
  body_en text not null,
  body_ur text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists facts_touch_updated_at on public.facts;
create trigger facts_touch_updated_at
  before update on public.facts
  for each row
  execute function public.touch_updated_at();

alter table public.facts enable row level security;

drop policy if exists "Read facts" on public.facts;
create policy "Read facts"
  on public.facts
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Staff write facts" on public.facts;
create policy "Staff write facts"
  on public.facts
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create index if not exists facts_created_at_idx on public.facts (created_at desc);

grant select on public.facts to anon, authenticated;
grant insert, update, delete on public.facts to authenticated;
