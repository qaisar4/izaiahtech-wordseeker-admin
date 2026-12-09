-- Faith Seasons for an existing Word Seeker database.
-- Run this in the Supabase SQL editor after supabase/content.sql.
-- The phone reads the active season with public.active_faith_season(date).
-- Featured seasons win. After that, a higher display_priority wins.
-- Dates are inclusive. No cron job is required.

create table if not exists public.faith_seasons (
  id text primary key,
  title_en text not null,
  title_ur text not null default '',
  description_en text not null default '',
  description_ur text not null default '',
  cover_image_url text not null default '',
  start_date date not null,
  end_date date not null,
  is_enabled boolean not null default true,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  display_priority integer not null default 0 check (display_priority >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint faith_seasons_dates check (end_date >= start_date)
);

update public.faith_seasons
set display_priority = 0
where display_priority < 0;

alter table public.faith_seasons
  drop constraint if exists faith_seasons_priority_nonnegative;
alter table public.faith_seasons
  add constraint faith_seasons_priority_nonnegative check (display_priority >= 0);

create table if not exists public.faith_season_content (
  id text primary key,
  season_id text not null references public.faith_seasons (id) on delete cascade,
  title_en text not null,
  title_ur text not null default '',
  description_en text not null default '',
  description_ur text not null default '',
  content_en text not null default '',
  content_ur text not null default '',
  image_url text not null default '',
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists faith_seasons_touch_updated_at on public.faith_seasons;
create trigger faith_seasons_touch_updated_at
  before update on public.faith_seasons
  for each row
  execute function public.touch_updated_at();

drop trigger if exists faith_season_content_touch_updated_at on public.faith_season_content;
create trigger faith_season_content_touch_updated_at
  before update on public.faith_season_content
  for each row
  execute function public.touch_updated_at();

alter table public.faith_seasons enable row level security;
alter table public.faith_season_content enable row level security;

drop policy if exists "Read eligible faith seasons" on public.faith_seasons;
create policy "Read eligible faith seasons"
  on public.faith_seasons
  for select
  to anon, authenticated
  using (is_enabled and is_published);

drop policy if exists "Staff read faith seasons" on public.faith_seasons;
create policy "Staff read faith seasons"
  on public.faith_seasons
  for select
  to authenticated
  using (public.is_staff());

drop policy if exists "Staff insert faith seasons" on public.faith_seasons;
create policy "Staff insert faith seasons"
  on public.faith_seasons
  for insert
  to authenticated
  with check (public.is_staff());

drop policy if exists "Staff update faith seasons" on public.faith_seasons;
create policy "Staff update faith seasons"
  on public.faith_seasons
  for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "Staff delete faith seasons" on public.faith_seasons;
create policy "Staff delete faith seasons"
  on public.faith_seasons
  for delete
  to authenticated
  using (public.is_staff());

drop policy if exists "Read published season topics" on public.faith_season_content;
create policy "Read published season topics"
  on public.faith_season_content
  for select
  to anon, authenticated
  using (
    is_published
    and exists (
      select 1
      from public.faith_seasons
      where faith_seasons.id = faith_season_content.season_id
        and faith_seasons.is_enabled
        and faith_seasons.is_published
    )
  );

drop policy if exists "Staff read season topics" on public.faith_season_content;
create policy "Staff read season topics"
  on public.faith_season_content
  for select
  to authenticated
  using (public.is_staff());

drop policy if exists "Staff insert season topics" on public.faith_season_content;
create policy "Staff insert season topics"
  on public.faith_season_content
  for insert
  to authenticated
  with check (public.is_staff());

drop policy if exists "Staff update season topics" on public.faith_season_content;
create policy "Staff update season topics"
  on public.faith_season_content
  for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "Staff delete season topics" on public.faith_season_content;
create policy "Staff delete season topics"
  on public.faith_season_content
  for delete
  to authenticated
  using (public.is_staff());

create index if not exists faith_seasons_window_idx
  on public.faith_seasons (is_enabled, is_published, start_date, end_date, is_featured desc, display_priority desc);

create index if not exists faith_season_content_order_idx
  on public.faith_season_content (season_id, display_order);

grant select on public.faith_seasons, public.faith_season_content to anon, authenticated;
grant insert, update, delete on public.faith_seasons, public.faith_season_content to authenticated;

create or replace function public.active_faith_season(on_date date default (timezone('utc', now()))::date)
returns setof public.faith_seasons
language sql
stable
security invoker
set search_path = public
as $$
  select *
  from public.faith_seasons
  where is_enabled
    and is_published
    and start_date <= on_date
    and end_date >= on_date
  order by is_featured desc, display_priority desc, start_date desc, created_at desc
  limit 1;
$$;

grant execute on function public.active_faith_season(date) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'faith-seasons',
  'faith-seasons',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read faith season images" on storage.objects;
create policy "Public read faith season images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'faith-seasons');

drop policy if exists "Staff insert faith season images" on storage.objects;
create policy "Staff insert faith season images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'faith-seasons' and public.is_staff());

drop policy if exists "Staff update faith season images" on storage.objects;
create policy "Staff update faith season images"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'faith-seasons' and public.is_staff())
  with check (bucket_id = 'faith-seasons' and public.is_staff());

drop policy if exists "Staff delete faith season images" on storage.objects;
create policy "Staff delete faith season images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'faith-seasons' and public.is_staff());

-- Topic pictures are bundled in the app. Supabase does not allow deleting
-- storage files from SQL. The admin removes leftover topic files through the Storage API.
comment on column public.faith_season_content.image_url is
  'Unused. The app shows one bundled picture for every topic.';
