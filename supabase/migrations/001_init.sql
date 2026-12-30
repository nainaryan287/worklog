-- Run once in the Supabase SQL Editor
begin;
create table public.subjects(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  created_at timestamptz not null default now(),
  unique(id,user_id), unique(user_id,name));
create table public.sessions(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  subject_id uuid, topic text not null default '', title text not null default '',
  notes text not null default '', tags text[] not null default '{}',
  started_at timestamptz not null default now(), ended_at timestamptz,
  paused_at timestamptz, paused_seconds int not null default 0 check (paused_seconds>=0),
  created_at timestamptz not null default now(),
  foreign key(subject_id,user_id) references public.subjects(id,user_id) on delete set null (subject_id),
  check (ended_at is null or (ended_at>started_at and paused_seconds<=extract(epoch from ended_at-started_at)+1)));
create unique index one_active_session on public.sessions(user_id) where ended_at is null;
create index sessions_user_start on public.sessions(user_id,started_at desc);
create table public.preferences(
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  daily_goal_min int not null default 120 check (daily_goal_min between 1 and 1440),
  streak_min int not null default 15 check (streak_min between 1 and 1440),
  timezone text not null default 'Asia/Kolkata');
do $$ declare t text; begin
  foreach t in array array['subjects','sessions','preferences'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('create policy own on public.%I for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid())',t);
    execute format('grant select,insert,update,delete on public.%I to authenticated',t);
  end loop;
end $$;
commit;
