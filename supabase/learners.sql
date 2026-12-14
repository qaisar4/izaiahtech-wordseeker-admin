-- Learner accounts: badge totals and a place for future purchases.
-- Run once in the Supabase SQL editor, after profiles.sql and content.sql.
-- Badges are the sum of xp_earned on that account's activity results.
-- The phone does not show this total. Admin reads it through the functions below.
-- Purchases stay empty until in-app purchases write a row. Clients cannot insert them.

alter table public.profiles
  add column if not exists badges integer not null default 0;

alter table public.profiles drop constraint if exists profiles_badges_check;
alter table public.profiles
  add constraint profiles_badges_check check (badges >= 0);

create table if not exists public.user_purchases (
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id text not null,
  purchased_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

alter table public.user_purchases enable row level security;

drop policy if exists "Users read own purchases" on public.user_purchases;
create policy "Users read own purchases"
  on public.user_purchases
  for select
  to authenticated
  using (auth.uid() = user_id);

grant select on public.user_purchases to authenticated;

create or replace function public.keep_profile_badges()
returns trigger
language plpgsql
as $$
begin
  if coalesce(current_setting('wordseeker.badge_write', true), '') = '1' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.badges := 0;
    return new;
  end if;
  new.badges := old.badges;
  return new;
end;
$$;

drop trigger if exists profiles_keep_badges on public.profiles;
create trigger profiles_keep_badges
  before insert or update on public.profiles
  for each row
  execute function public.keep_profile_badges();

create or replace function public.refresh_profile_badges(p_learner_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  learner uuid;
  total integer;
begin
  begin
    learner := trim(p_learner_id)::uuid;
  exception
    when invalid_text_representation then
      return;
  end;

  select coalesce(sum(activity_results.xp_earned), 0)::integer
    into total
  from public.activity_results
  where activity_results.learner_id = learner::text;

  perform set_config('wordseeker.badge_write', '1', true);

  update public.profiles
  set badges = total
  where id = learner;
end;
$$;

revoke all on function public.refresh_profile_badges(text) from public, anon, authenticated;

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

  perform public.refresh_profile_badges(trim(p_learner_id));
end;
$$;

create or replace function public.list_learners()
returns table (
  id uuid,
  email text,
  display_name text,
  age integer,
  onboarded_at timestamptz,
  created_at timestamptz,
  badges integer,
  activities_completed integer,
  reflects_completed integer,
  purchases integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;

  return query
  select
    profiles.id,
    coalesce(users.email, '')::text,
    coalesce(
      users.raw_user_meta_data ->> 'full_name',
      users.raw_user_meta_data ->> 'name',
      ''
    )::text,
    profiles.age,
    profiles.onboarded_at,
    profiles.created_at,
    profiles.badges,
    coalesce(counts.activities, 0)::integer,
    coalesce(counts.reflects, 0)::integer,
    coalesce(buys.total, 0)::integer
  from public.profiles
  join auth.users on users.id = profiles.id
  left join lateral (
    select
      (count(*) filter (where coalesce(activities.type, '') <> 'scripture_challenge'))::integer as activities,
      (count(*) filter (where activities.type = 'scripture_challenge'))::integer as reflects
    from public.activity_results
    left join public.activities on activities.id = activity_results.activity_id
    where activity_results.learner_id = profiles.id::text
  ) counts on true
  left join lateral (
    select count(*)::integer as total
    from public.user_purchases
    where user_purchases.user_id = profiles.id
  ) buys on true
  order by profiles.created_at desc;
end;
$$;

create or replace function public.list_learner_results(p_learner_id uuid)
returns table (
  activity_id text,
  title_en text,
  activity_type text,
  score integer,
  correct_answers integer,
  total_questions integer,
  badges integer,
  completed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;

  return query
  select
    activity_results.activity_id::text,
    coalesce(activities.title_en, 'Removed activity')::text,
    coalesce(activities.type, '')::text,
    activity_results.score,
    activity_results.correct_answers,
    activity_results.total_questions,
    activity_results.xp_earned,
    activity_results.completed_at
  from public.activity_results
  left join public.activities on activities.id = activity_results.activity_id
  where activity_results.learner_id = p_learner_id::text
  order by activity_results.completed_at desc;
end;
$$;

create or replace function public.list_learner_purchases(p_learner_id uuid)
returns table (
  product_id text,
  purchased_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;

  return query
  select user_purchases.product_id::text, user_purchases.purchased_at
  from public.user_purchases
  where user_purchases.user_id = p_learner_id
  order by user_purchases.purchased_at desc;
end;
$$;

revoke all on function public.list_learners() from public;
revoke all on function public.list_learner_results(uuid) from public;
revoke all on function public.list_learner_purchases(uuid) from public;
grant execute on function public.list_learners() to authenticated;
grant execute on function public.list_learner_results(uuid) to authenticated;
grant execute on function public.list_learner_purchases(uuid) to authenticated;

create table if not exists public.activity_answers (
  learner_id text not null,
  activity_id text not null,
  question_id text not null,
  option_id text not null default '',
  correct boolean not null,
  primary key (learner_id, activity_id, question_id)
);

alter table public.activity_answers enable row level security;
revoke all on public.activity_answers from anon, authenticated;

create or replace function public.save_activity_answers(
  p_learner_id text,
  p_activity_id text,
  p_answers jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  learner text := trim(p_learner_id);
  activity text := trim(p_activity_id);
  item jsonb;
begin
  if learner is null or length(learner) = 0 or activity is null or length(activity) = 0 then
    raise exception 'learner and activity are required';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    raise exception 'answers are required';
  end if;
  if not exists (
    select 1
    from public.activity_results
    where activity_results.learner_id = learner
      and activity_results.activity_id = activity
  ) then
    return;
  end if;

  delete from public.activity_answers
  where activity_answers.learner_id = learner
    and activity_answers.activity_id = activity;

  for item in select value from jsonb_array_elements(p_answers)
  loop
    if coalesce(item ->> 'question_id', '') = '' then
      continue;
    end if;
    insert into public.activity_answers (learner_id, activity_id, question_id, option_id, correct)
    values (
      learner,
      activity,
      item ->> 'question_id',
      coalesce(item ->> 'option_id', ''),
      coalesce((item ->> 'correct')::boolean, false)
    )
    on conflict (learner_id, activity_id, question_id) do update
    set
      option_id = excluded.option_id,
      correct = excluded.correct;
  end loop;
end;
$$;

create or replace function public.list_learner_answers(p_learner_id uuid)
returns table (
  activity_id text,
  question_id text,
  prompt_en text,
  chosen_en text,
  correct_en text,
  correct boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;

  return query
  select
    activity_answers.activity_id::text,
    activity_answers.question_id::text,
    coalesce(questions.question_text_en, 'Removed question')::text,
    coalesce(picked.option_text_en, '')::text,
    coalesce(right_answer.option_text_en, '')::text,
    activity_answers.correct
  from public.activity_answers
  left join public.questions on questions.id = activity_answers.question_id
  left join public.question_options picked on picked.id = activity_answers.option_id
  left join lateral (
    select question_options.option_text_en
    from public.question_options
    where question_options.question_id = activity_answers.question_id
      and question_options.is_correct
    order by question_options.sort_order
    limit 1
  ) right_answer on true
  where activity_answers.learner_id = p_learner_id::text
  order by questions.created_at nulls last, activity_answers.question_id;
end;
$$;

revoke all on function public.save_activity_answers(text, text, jsonb) from public;
revoke all on function public.list_learner_answers(uuid) from public;
grant execute on function public.save_activity_answers(text, text, jsonb) to anon, authenticated;
grant execute on function public.list_learner_answers(uuid) to authenticated;

select public.refresh_profile_badges(id::text) from public.profiles;
