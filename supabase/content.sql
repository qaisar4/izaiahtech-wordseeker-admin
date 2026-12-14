-- Published content and learner results.
-- Run after supabase/admin_profiles.sql.

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_profiles
    where id = auth.uid()
  );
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

create table if not exists public.activities (
  id text primary key,
  type text not null check (type in ('learn', 'scripture_challenge', 'read_reflect', 'true_false', 'who_is_this')),
  title_en text not null,
  title_ur text not null,
  description_en text not null default '',
  description_ur text not null default '',
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id text primary key,
  activity_id text not null references public.activities (id) on delete cascade,
  category text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  question_text_en text not null,
  question_text_ur text not null,
  passage_en text not null default '',
  passage_ur text not null default '',
  bible_reference text not null default '',
  explanation_en text not null default '',
  explanation_ur text not null default '',
  xp_value integer not null default 10 check (xp_value >= 0),
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.question_options (
  id text primary key,
  question_id text not null references public.questions (id) on delete cascade,
  option_text_en text not null,
  option_text_ur text not null,
  is_correct boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists public.daily_verses (
  id text primary key,
  verse_date date not null unique,
  reference_en text not null,
  reference_ur text not null,
  verse_en text not null,
  verse_ur text not null,
  explanation_en text not null,
  explanation_ur text not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.prayers (
  id text primary key,
  category_en text not null,
  category_ur text not null,
  prayer_en text not null,
  prayer_ur text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

create table if not exists public.activity_results (
  learner_id text not null,
  activity_id text not null references public.activities (id) on delete cascade,
  score integer not null check (score >= 0 and score <= 100),
  correct_answers integer not null check (correct_answers >= 0),
  total_questions integer not null check (total_questions >= 0),
  xp_earned integer not null check (xp_earned >= 0),
  completed_at timestamptz not null default now(),
  primary key (learner_id, activity_id)
);

drop trigger if exists prayers_touch_updated_at on public.prayers;
create trigger prayers_touch_updated_at
  before update on public.prayers
  for each row
  execute function public.touch_updated_at();

drop trigger if exists facts_touch_updated_at on public.facts;
create trigger facts_touch_updated_at
  before update on public.facts
  for each row
  execute function public.touch_updated_at();

alter table public.activities enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.daily_verses enable row level security;
alter table public.prayers enable row level security;
alter table public.facts enable row level security;
alter table public.activity_results enable row level security;

drop policy if exists "Read activities" on public.activities;
create policy "Read activities"
  on public.activities
  for select
  to anon, authenticated
  using (is_active or public.is_staff());

drop policy if exists "Staff write activities" on public.activities;
create policy "Staff write activities"
  on public.activities
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "Read questions" on public.questions;
create policy "Read questions"
  on public.questions
  for select
  to anon, authenticated
  using (
    public.is_staff()
    or (
      is_active
      and exists (
        select 1 from public.activities
        where activities.id = questions.activity_id
          and activities.is_active
      )
    )
  );

drop policy if exists "Staff write questions" on public.questions;
create policy "Staff write questions"
  on public.questions
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "Read options" on public.question_options;
create policy "Read options"
  on public.question_options
  for select
  to anon, authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.questions
      join public.activities on activities.id = questions.activity_id
      where questions.id = question_options.question_id
        and questions.is_active
        and activities.is_active
    )
  );

drop policy if exists "Staff write options" on public.question_options;
create policy "Staff write options"
  on public.question_options
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "Read verses" on public.daily_verses;
create policy "Read verses"
  on public.daily_verses
  for select
  to anon, authenticated
  using (is_active or public.is_staff());

drop policy if exists "Staff write verses" on public.daily_verses;
create policy "Staff write verses"
  on public.daily_verses
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "Read prayers" on public.prayers;
create policy "Read prayers"
  on public.prayers
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Staff write prayers" on public.prayers;
create policy "Staff write prayers"
  on public.prayers
  for all
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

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

create index if not exists activities_type_created_idx on public.activities (type, created_at desc);
create index if not exists questions_activity_id_idx on public.questions (activity_id);
create index if not exists question_options_question_id_idx on public.question_options (question_id, sort_order);
create index if not exists daily_verses_date_idx on public.daily_verses (verse_date);
create index if not exists prayers_created_at_idx on public.prayers (created_at desc);
create index if not exists facts_created_at_idx on public.facts (created_at desc);

grant select on public.activities, public.questions, public.question_options, public.daily_verses, public.prayers, public.facts to anon, authenticated;
grant insert, update, delete on public.activities, public.questions, public.question_options, public.daily_verses, public.prayers, public.facts to authenticated;
revoke all on public.activity_results from anon, authenticated;

create or replace function public.save_activity_result(
  p_learner_id text,
  p_activity_id text,
  p_score integer,
  p_correct_answers integer,
  p_total_questions integer,
  p_xp_earned integer,
  p_completed_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_learner_id is null or length(trim(p_learner_id)) = 0 then
    raise exception 'learner is required';
  end if;
  if p_score < 0 or p_score > 100 or p_correct_answers < 0 or p_total_questions < 0 or p_xp_earned < 0 then
    raise exception 'invalid result';
  end if;

  insert into public.activity_results (
    learner_id,
    activity_id,
    score,
    correct_answers,
    total_questions,
    xp_earned,
    completed_at
  )
  values (
    trim(p_learner_id),
    p_activity_id,
    p_score,
    p_correct_answers,
    p_total_questions,
    p_xp_earned,
    coalesce(p_completed_at, now())
  )
  on conflict (learner_id, activity_id) do update
  set
    score = excluded.score,
    correct_answers = excluded.correct_answers,
    total_questions = excluded.total_questions,
    xp_earned = excluded.xp_earned,
    completed_at = excluded.completed_at
  where public.activity_results.xp_earned < excluded.xp_earned
     or (
       public.activity_results.xp_earned = excluded.xp_earned
       and public.activity_results.score <= excluded.score
     );

  if to_regprocedure('public.refresh_profile_badges(text)') is not null then
    perform public.refresh_profile_badges(trim(p_learner_id));
  end if;
end;
$$;

create or replace function public.list_activity_results(p_learner_id text)
returns table (
  activity_id text,
  score integer,
  correct_answers integer,
  total_questions integer,
  xp_earned integer,
  completed_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    activity_results.activity_id,
    activity_results.score,
    activity_results.correct_answers,
    activity_results.total_questions,
    activity_results.xp_earned,
    activity_results.completed_at
  from public.activity_results
  where activity_results.learner_id = trim(p_learner_id);
$$;

grant execute on function public.save_activity_result(text, text, integer, integer, integer, integer, timestamptz) to anon, authenticated;
grant execute on function public.list_activity_results(text) to anon, authenticated;

-- Faith Seasons. Existing databases can run supabase/faith_seasons.sql on its own.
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
