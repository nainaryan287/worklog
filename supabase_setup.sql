-- WORKLOG: Supabase setup. Paste into SQL Editor and Run. Safe to re-run on a fresh or existing project.

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text, avatar_url text,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text,
  color text not null default '#10A77A' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  icon text not null default 'book-open',
  weekly_target_minutes int check (weekly_target_minutes >= 0),
  monthly_target_minutes int check (monthly_target_minutes >= 0),
  is_archived boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (id, user_id), unique (user_id, name)
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'system' check (theme in ('light','dark','system')),
  time_format text not null default '12h' check (time_format in ('12h','24h')),
  date_format text not null default 'DD/MM/YYYY',
  timezone text not null default 'UTC',
  week_starts_on smallint not null default 1 check (week_starts_on in (0,1)),
  daily_goal_minutes int not null default 360 check (daily_goal_minutes >= 0),
  weekly_goal_minutes int not null default 2520 check (weekly_goal_minutes >= 0),
  monthly_goal_minutes int not null default 10800 check (monthly_goal_minutes >= 0),
  streak_threshold_minutes int not null default 120 check (streak_threshold_minutes >= 0),
  default_subject_id uuid,
  notification_preferences jsonb not null default '{"daily_reminder":false,"goal_complete":true,"streak_reminder":false}',
  heatmap_thresholds jsonb not null default '[0,120,240,360,480]',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (default_subject_id, user_id) references public.subjects(id, user_id) on delete restrict
);

-- duration_minutes is always stored. 'timed' rows carry start/end (same day, end > start); 'duration' rows carry neither.
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),   -- clients may supply their own UUID (offline creation, idempotent upsert)
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid not null,
  session_date date not null,
  start_time time, end_time time,
  duration_minutes int not null check (duration_minutes between 1 and 1440),
  entry_type text not null check (entry_type in ('timed','duration')),
  notes text,
  focus_rating smallint check (focus_rating between 1 and 5),
  productivity_rating smallint check (productivity_rating between 1 and 5),
  difficulty_rating smallint check (difficulty_rating between 1 and 5),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  -- Composite FK: a session can only point at a subject owned by the same user. RESTRICT keeps history safe (archive instead of delete).
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete restrict,
  check (
    (entry_type = 'timed' and start_time is not null and end_time is not null and end_time > start_time
       and duration_minutes = round(extract(epoch from (end_time - start_time)) / 60))
    or (entry_type = 'duration' and start_time is null and end_time is null)
  )
);

create table if not exists public.study_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid,
  name text not null,
  goal_type text not null check (goal_type in ('daily','weekly','monthly','custom')),
  target_minutes int not null check (target_minutes > 0),
  period_start date not null, period_end date not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check (period_end >= period_start),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete cascade
);

create table if not exists public.daily_journals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  journal_date date not null,
  studied text, accomplishments text, difficulties text, next_day_plan text, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, journal_date)
);

create table if not exists public.session_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid not null,
  name text not null,
  default_duration_minutes int check (default_duration_minutes between 1 and 1440),
  default_notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects(id, user_id) on delete cascade
);

-- ---------- Indexes ----------
create index if not exists idx_sessions_user_date on public.study_sessions (user_id, session_date);
create index if not exists idx_sessions_user_subject on public.study_sessions (user_id, subject_id);
create index if not exists idx_goals_user_period on public.study_goals (user_id, period_start, period_end);
create index if not exists idx_subjects_user on public.subjects (user_id);

-- ---------- updated_at triggers ----------
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

do $$ declare t text; begin
  foreach t in array array['profiles','subjects','user_settings','study_sessions','study_goals','daily_journals','session_templates'] loop
    execute format('drop trigger if exists trg_updated_at on public.%I', t);
    execute format('create trigger trg_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------- Profile + settings on sign-up ----------
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1))) on conflict do nothing;
  insert into public.user_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
drop policy if exists own_profile on public.profiles;
create policy own_profile on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$ declare t text; begin
  foreach t in array array['subjects','user_settings','study_sessions','study_goals','daily_journals','session_templates'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists own_rows on public.%I', t);
    execute format('create policy own_rows on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ---------- Permissions (anon gets nothing) ----------
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
