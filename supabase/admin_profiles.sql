-- Staff accounts for the admin panel.
-- Run this once in the Supabase SQL editor.
-- Signup already stores the role on the auth user. This table locks that role
-- so a person cannot later change their own metadata and become an admin.

create table if not exists public.admin_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);

alter table public.admin_profiles enable row level security;

drop policy if exists "Staff can read their own profile" on public.admin_profiles;
create policy "Staff can read their own profile"
  on public.admin_profiles
  for select
  to authenticated
  using (auth.uid() = id);

create or replace function public.handle_admin_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  chosen text;
begin
  chosen := new.raw_user_meta_data ->> 'role';
  if chosen in ('admin', 'editor') then
    insert into public.admin_profiles (id, email, role)
    values (new.id, coalesce(new.email, ''), chosen)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_admin_profile on auth.users;
create trigger on_auth_user_created_admin_profile
  after insert on auth.users
  for each row
  execute function public.handle_admin_profile();

insert into public.admin_profiles (id, email, role)
select id, coalesce(email, ''), raw_user_meta_data ->> 'role'
from auth.users
where raw_user_meta_data ->> 'role' in ('admin', 'editor')
on conflict (id) do nothing;
