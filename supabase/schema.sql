-- Daybook database. Run once in the Supabase SQL Editor. Safe to run again.
--
-- The app saves to the phone first, then copies changes here.
--   * created_at, updated_at, deleted_at: milliseconds from the device that made the change.
--   * rev: goes up with every saved change. Devices ask for "everything after rev N".
--   * Nothing is ever removed by the app. Deleting sets deleted_at, so other devices hear about it.

create sequence if not exists public.sync_rev;

-- Runs before every save. Keeps the newest version of a row and numbers the change.
create or replace function public.before_sync_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- An older or repeated change is ignored, so a phone that was offline cannot undo newer edits.
  if tg_op = 'UPDATE' and new.updated_at <= old.updated_at then
    return null;
  end if;
  -- One save at a time for each person, so rev numbers become visible in order and none is skipped.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  new.rev := nextval('public.sync_rev');
  return new;
end;
$$;
revoke all on function public.before_sync_write() from public, anon, authenticated;
revoke all on sequence public.sync_rev from public, anon, authenticated;

-- tasks
create table if not exists public.tasks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 100),
  space text not null check (space in ('work', 'personal')),
  title text not null check (char_length(title) between 1 and 500),
  date date not null,
  remind_at text check (remind_at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  done_on date,
  dropped_on date,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  rev bigint not null,
  primary key (user_id, id)
);
create index if not exists tasks_sync on public.tasks (user_id, rev);

create or replace trigger tasks_sync before insert or update on public.tasks
  for each row execute function public.before_sync_write();

alter table public.tasks enable row level security;
revoke all on public.tasks from anon, authenticated;
grant select, insert, update on public.tasks to authenticated;

drop policy if exists "Read own tasks" on public.tasks;
create policy "Read own tasks" on public.tasks for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Add own tasks" on public.tasks;
create policy "Add own tasks" on public.tasks for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Change own tasks" on public.tasks;
create policy "Change own tasks" on public.tasks for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- habits
create table if not exists public.habits (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 100),
  space text not null check (space in ('work', 'personal')),
  name text not null check (char_length(name) between 1 and 500),
  colour text not null check (colour in ('teal', 'purple', 'amber', 'coral')),
  icon text not null check (char_length(icon) between 1 and 500),
  schedules jsonb not null check (jsonb_typeof(schedules) = 'array'),
  pauses jsonb not null check (jsonb_typeof(pauses) = 'array'),
  remind_at text check (remind_at ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  rev bigint not null,
  primary key (user_id, id)
);
create index if not exists habits_sync on public.habits (user_id, rev);

create or replace trigger habits_sync before insert or update on public.habits
  for each row execute function public.before_sync_write();

alter table public.habits enable row level security;
revoke all on public.habits from anon, authenticated;
grant select, insert, update on public.habits to authenticated;

drop policy if exists "Read own habits" on public.habits;
create policy "Read own habits" on public.habits for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Add own habits" on public.habits;
create policy "Add own habits" on public.habits for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Change own habits" on public.habits;
create policy "Change own habits" on public.habits for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- habit_logs
create table if not exists public.habit_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 100),
  space text not null check (space in ('work', 'personal')),
  habit_id text not null,
  date date not null,
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  rev bigint not null,
  primary key (user_id, id)
);
create index if not exists habit_logs_sync on public.habit_logs (user_id, rev);

create or replace trigger habit_logs_sync before insert or update on public.habit_logs
  for each row execute function public.before_sync_write();

alter table public.habit_logs enable row level security;
revoke all on public.habit_logs from anon, authenticated;
grant select, insert, update on public.habit_logs to authenticated;

drop policy if exists "Read own habit_logs" on public.habit_logs;
create policy "Read own habit_logs" on public.habit_logs for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Add own habit_logs" on public.habit_logs;
create policy "Add own habit_logs" on public.habit_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Change own habit_logs" on public.habit_logs;
create policy "Change own habit_logs" on public.habit_logs for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- notes
create table if not exists public.notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) between 1 and 100),
  space text not null check (space in ('work', 'personal')),
  date date not null,
  text text not null check (char_length(text) <= 500),
  created_at bigint not null,
  updated_at bigint not null,
  deleted_at bigint,
  rev bigint not null,
  primary key (user_id, id)
);
create index if not exists notes_sync on public.notes (user_id, rev);

create or replace trigger notes_sync before insert or update on public.notes
  for each row execute function public.before_sync_write();

alter table public.notes enable row level security;
revoke all on public.notes from anon, authenticated;
grant select, insert, update on public.notes to authenticated;

drop policy if exists "Read own notes" on public.notes;
create policy "Read own notes" on public.notes for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Add own notes" on public.notes;
create policy "Add own notes" on public.notes for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "Change own notes" on public.notes;
create policy "Change own notes" on public.notes for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- push_subscriptions: where to send notifications, one row for each device that turned them on.
-- Not synced. The app saves it directly, and the `push` Edge Function reads it.
create table if not exists public.push_subscriptions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  time_zone text not null check (char_length(time_zone) <= 100),
  created_at timestamptz not null default now(),
  primary key (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated, service_role;

drop policy if exists "Use own push_subscriptions" on public.push_subscriptions;
create policy "Use own push_subscriptions" on public.push_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- push_keys: signs notifications. The Edge Function makes it on first use. Nobody else can read it.
create table if not exists public.push_keys (
  id int primary key check (id = 1),
  public_key text not null,
  private_key text not null
);

alter table public.push_keys enable row level security;
revoke all on public.push_keys from anon, authenticated;
grant select, insert, update on public.push_keys to service_role;

-- Reminders. Every minute the database looks for tasks and habits whose reminder time has come.
-- Ones without a time are never looked at, and the Edge Function is only called when something is due.
alter table public.push_subscriptions add column if not exists seen_at timestamptz not null default now();
create index if not exists tasks_reminders on public.tasks (user_id, date) where remind_at is not null;

-- The last minute that was checked, so no reminder is sent twice or skipped.
create table if not exists public.reminder_clock (
  id int primary key check (id = 1),
  checked_to timestamptz not null
);
insert into public.reminder_clock values (1, date_trunc('minute', now())) on conflict do nothing;
alter table public.reminder_clock enable row level security;
revoke all on public.reminder_clock from anon, authenticated;

-- Reminders waiting for the Edge Function to send them.
create table if not exists public.push_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);
alter table public.push_queue enable row level security;
revoke all on public.push_queue from anon, authenticated;
grant select, delete on public.push_queue to service_role;

-- Whether to remind about a habit on a day. Follows isDueOn in src/domain/habits.ts, except that a
-- monthly habit is only reminded on its date, not on every day until it is done.
create or replace function public.habit_due(habit public.habits, day date)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
declare
  entry jsonb;
  plan jsonb;
  week date := date_trunc('week', day)::date;
  month_end int := extract(day from date_trunc('month', day) + interval '1 month - 1 day');
begin
  select s into entry from jsonb_array_elements(habit.schedules) s
    where (s ->> 'from')::date <= day order by (s ->> 'from')::date desc limit 1;
  if entry is null or exists (
    select from jsonb_array_elements(habit.pauses) p
    where (p ->> 'from')::date <= day and (p ->> 'to' is null or day < (p ->> 'to')::date)
  ) then
    return false;
  end if;
  plan := entry -> 'schedule';
  return case plan ->> 'type'
    when 'daily' then true
    when 'weekdays' then plan -> 'days' @> to_jsonb(extract(isodow from day)::int - 1)
    when 'monthly' then extract(day from day) = least((plan ->> 'day')::int, month_end)
    when 'weekly' then (plan ->> 'times')::int > (
      select count(*) from public.habit_logs l
      where l.user_id = habit.user_id and l.habit_id = habit.id and l.deleted_at is null
        and l.date between greatest(week, (entry ->> 'from')::date) and day
    )
    else false
  end;
end;
$$;

-- What to remind one person about after `since` and up to `upto`, in their local time.
create or replace function public.due_reminders(person uuid, since timestamp, upto timestamp)
returns table (title text)
language sql
stable
set search_path = ''
as $$
  with days as (select since::date as day union select upto::date)
  select t.title from days join public.tasks t
    on t.user_id = person and t.date = days.day and t.remind_at is not null
    and t.done_on is null and t.dropped_on is null and t.deleted_at is null
  where days.day + t.remind_at::time > since and days.day + t.remind_at::time <= upto
  union all
  select h.name from days join public.habits h
    on h.user_id = person and h.remind_at is not null and h.deleted_at is null
  where days.day + h.remind_at::time > since and days.day + h.remind_at::time <= upto
    and not exists (
      select from public.habit_logs l
      where l.user_id = person and l.habit_id = h.id and l.date = days.day and l.deleted_at is null
    )
    and public.habit_due(h, days.day);
$$;

create or replace function public.send_reminders()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  since timestamptz;
  upto timestamptz := date_trunc('minute', now());
  device record;
begin
  select checked_to into since from public.reminder_clock for update;
  if since < upto then
    update public.reminder_clock set checked_to = upto;
    -- After an outage, anything more than 15 minutes late is skipped.
    since := greatest(since, upto - interval '15 minutes');
    -- Each person once, in the time zone of the device they used last.
    for device in
      select distinct on (user_id) user_id, time_zone from public.push_subscriptions order by user_id, seen_at desc
    loop
      begin
        insert into public.push_queue (user_id, title)
          select device.user_id, r.title
          from public.due_reminders(device.user_id, since at time zone device.time_zone, upto at time zone device.time_zone) r;
      exception when others then
        raise warning 'Reminders skipped for one person: %', sqlerrm; -- bad data must not stop everyone else's
      end;
    end loop;
  end if;

  delete from public.push_queue where created_at < now() - interval '15 minutes';
  if exists (select from public.push_queue) then
    -- The address and the publishable key are public: they are also in the website's code.
    perform net.http_post(
      url := 'https://hyniconpcawqtinprmln.supabase.co/functions/v1/push',
      headers := '{"Content-Type": "application/json", "apikey": "sb_publishable_MCcMCgdAzwHojpL22q7JpA_lwjYBUax"}'::jsonb,
      body := '{"action": "due"}'::jsonb,
      timeout_milliseconds := 15000
    );
  end if;
end;
$$;

revoke all on function public.habit_due(public.habits, date) from public, anon, authenticated;
revoke all on function public.due_reminders(uuid, timestamp, timestamp) from public, anon, authenticated;
revoke all on function public.send_reminders() from public, anon, authenticated;

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
select cron.schedule('daybook-reminders', '* * * * *', 'select public.send_reminders()');
-- The timer keeps a record of every run. A few days of it is plenty.
select cron.schedule('daybook-tidy', '30 20 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
