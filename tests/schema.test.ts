// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { addDays } from '../src/domain/dates';
import { isDueOn, type Habit, type Schedule } from '../src/domain/habits';
import { habit } from './make';

const ME = '11111111-1111-1111-1111-111111111111';
const OTHER = '22222222-2222-2222-2222-222222222222';
let db: PGlite;

/** Runs SQL the way the Supabase API does: as a role, with the signed-in user's id. */
async function as<T>(role: 'authenticated' | 'anon' | 'service_role', user: string, sql: string): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${role}; set local test.uid = '${user}'`);
    return (await tx.query<T>(sql)).rows;
  });
}

const save = (title: string, updatedAt: number, user = '') => `
  insert into public.tasks (${user && 'user_id,'} id, space, title, date, created_at, updated_at)
  values (${user && `'${user}',`} 't1', 'work', '${title}', '2027-01-01', 1, ${updatedAt})
  on conflict (user_id, id) do update set title = excluded.title, updated_at = excluded.updated_at`;

beforeAll(async () => {
  db = new PGlite();
  // The parts of Supabase that the schema relies on, including its open default grants.
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on sequences to anon, authenticated;
    insert into auth.users values ('${ME}'), ('${OTHER}');
  `);
  // Stand-ins for Supabase's timer and web requests.
  await db.exec(`
    create schema cron; create schema net; create table net.calls (body jsonb);
    create function cron.schedule(text, text, text) returns int language sql as 'select 1';
    create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds int) returns int
      language sql as 'insert into net.calls values (body); select 1';
  `);
  const schema = readFileSync('supabase/schema.sql', 'utf8').replace(/^create extension.*$/gm, '');
  await db.exec(schema);
  await db.exec(schema); // safe to run twice
}, 30_000);

it('has access rules on every table', async () => {
  const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
    `select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'`,
  );
  expect(rows.map((r) => r.relname).sort()).toEqual(['habit_logs', 'habits', 'notes', 'push_keys', 'push_queue', 'push_subscriptions', 'reminder_clock', 'tasks']);
  expect(rows.every((r) => r.relrowsecurity)).toBe(true);
});

it('keeps the newest change and ignores older or repeated ones', async () => {
  const read = async () => (await as<{ title: string; rev: number }>('authenticated', ME, 'select title, rev from tasks'))[0]!;
  await as('authenticated', ME, save('first', 100));
  const first = await read();
  await as('authenticated', ME, save('older', 50));
  await as('authenticated', ME, save('same time', 100));
  expect(await read()).toEqual(first);
  await as('authenticated', ME, save('newer', 200));
  expect((await read()).title).toBe('newer');
  expect((await read()).rev).toBeGreaterThan(first.rev);
});

it('hides one person’s rows from everyone else', async () => {
  expect(await as('authenticated', OTHER, 'select * from tasks')).toEqual([]);
  await as('authenticated', OTHER, `update tasks set title = 'hacked', updated_at = 999`);
  expect(await as('authenticated', ME, 'select title from tasks')).toEqual([{ title: 'newer' }]);
  await expect(as('authenticated', OTHER, save('planted', 999, ME))).rejects.toThrow(/row-level security/);
});

it('gives signed-out visitors nothing, and lets nobody erase rows', async () => {
  for (const table of ['tasks', 'habits', 'habit_logs', 'notes']) {
    await expect(as('anon', '', `select * from ${table}`)).rejects.toThrow(/permission denied/);
    await expect(as('authenticated', ME, `delete from ${table}`)).rejects.toThrow(/permission denied/);
  }
});

it('keeps devices private, and the sending key away from everyone but the server', async () => {
  const device = (user: string) => `insert into push_subscriptions (user_id, endpoint, p256dh, auth, time_zone)
    values ('${user}', 'https://web.push.apple.com/x', 'a', 'b', 'Asia/Kolkata')`;
  await as('authenticated', ME, device(ME));
  await expect(as('authenticated', OTHER, device(ME))).rejects.toThrow(/row-level security/);
  await as('authenticated', OTHER, 'delete from push_subscriptions');
  expect(await as('authenticated', OTHER, 'select * from push_subscriptions')).toEqual([]);
  expect(await as('service_role', '', 'select endpoint from push_subscriptions')).toHaveLength(1);

  await as('service_role', '', `insert into push_keys values (1, 'public', 'private')`);
  expect(await as('service_role', '', 'select * from push_keys')).toHaveLength(1);
  for (const role of ['anon', 'authenticated'] as const) {
    for (const hidden of ['* from push_keys', '* from push_queue', '* from reminder_clock', 'send_reminders()']) {
      await expect(as(role, ME, `select ${hidden}`)).rejects.toThrow(/permission denied/);
    }
  }
});

const saveHabit = (h: Habit) => db.query(
  `insert into habits (user_id, id, space, name, colour, icon, schedules, pauses, remind_at, created_at, updated_at)
   values ($1, $2, 'personal', $3, 'teal', 'sun', $4, $5, $6, 0, 0)`,
  [ME, h.id, h.name, JSON.stringify(h.schedules), JSON.stringify(h.pauses), h.remindAt],
);
const tick = (id: string, date: string) => db.query(
  `insert into habit_logs (user_id, id, space, habit_id, date, created_at, updated_at) values ($1, $2, 'personal', $3, $4, 0, 0)`,
  [ME, `${id}:${date}`, id, date],
);

it('agrees with the app about which days a habit is due', async () => {
  const schedules: Schedule[] = [
    { type: 'daily' }, { type: 'weekdays', days: [0, 2, 6] }, { type: 'weekly', times: 2 }, { type: 'monthly', day: 31 },
  ];
  const habits = schedules.map((schedule, i) => habit(`same${i}`, schedule, {
    // Starts mid-week, changes schedule once and is paused for a while.
    schedules: [{ from: '2026-12-02', schedule }, { from: '2027-02-10', schedule: schedules[(i + 1) % 4]! }],
    pauses: [{ from: '2027-01-12', to: '2027-01-15' }, { from: '2027-03-20', to: null }],
  }));
  const done = new Set<string>();
  for (let day = '2026-12-02', i = 0; day < '2027-03-25'; day = addDays(day, 1), i++) if (i % 5 === 0 || i % 7 === 3) done.add(day);
  for (const h of habits) {
    await saveHabit(h);
    for (const day of done) await tick(h.id, day);
  }
  for (const h of habits) {
    const { rows } = await db.query<{ day: string; due: boolean }>(
      `select to_char(d, 'YYYY-MM-DD') as day, habit_due(h, d::date) as due
       from habits h, generate_series('2026-11-28'::date, '2027-03-25', interval '1 day') d where h.id = $1`, [h.id],
    );
    for (const { day, due } of rows) {
      if (done.has(day)) continue; // already ticked, so never reminded
      const knownThen = new Set([...done].filter((d) => d <= day)); // later ticks did not exist yet
      const schedule = h.schedules.filter((s) => s.from <= day).at(-1)?.schedule;
      const lastDay = addDays(day, 1).endsWith('-01');
      const expected = schedule?.type === 'monthly' ? lastDay && !(day >= '2027-03-20') : isDueOn(h, knownThen, day);
      expect([h.id, day, due]).toEqual([h.id, day, expected]);
    }
  }
});

it('queues each reminder once, at its local time, and only when there is one', async () => {
  await db.exec(`delete from push_subscriptions; delete from habits; delete from habit_logs; delete from tasks; delete from net.calls`);
  const add = (id: string, over: string, user = ME) => db.exec(
    `insert into tasks (user_id, id, space, title, date, created_at, updated_at) values ('${user}', '${id}', 'personal', '${id}', '2000-01-01', 0, 0);
     update tasks set ${over}, updated_at = 1 where id = '${id}'`,
  );
  // "Now" is the real clock here, so times are worked out from it: Kolkata is 5 hours 30 minutes ahead.
  const at = (minutes: number) => `date = ((now() + interval '${minutes} min') at time zone 'Asia/Kolkata')::date,
    remind_at = to_char((now() + interval '${minutes} min') at time zone 'Asia/Kolkata', 'HH24:MI')`;
  const run = async (minutesAgo: number) => {
    await db.exec(`delete from push_queue; update reminder_clock set checked_to = date_trunc('minute', now()) - interval '${minutesAgo} min'; select send_reminders()`);
    return (await db.query<{ title: string }>('select title from push_queue order by title')).rows.map((r) => r.title);
  };
  await add('due', at(-1));
  await add('no time', `date = (now() at time zone 'Asia/Kolkata')::date`);
  await add('later', at(30));
  await add('too old', at(-40));
  await add('done', `${at(-1)}, done_on = '2027-01-01'`);
  await add('dropped', `${at(-1)}, dropped_on = '2027-01-01'`);
  await add('deleted', `${at(-1)}, deleted_at = 1`);
  await add('other person', at(-1), OTHER);
  expect(await run(3)).toEqual([]); // nobody has notifications on
  expect((await db.query('select * from net.calls')).rows).toEqual([]); // so nothing is called

  await db.exec(`insert into push_subscriptions (user_id, endpoint, p256dh, auth, time_zone, seen_at) values
    ('${ME}', 'https://a', 'a', 'b', 'Europe/London', now() - interval '1 day'), ('${ME}', 'https://b', 'a', 'b', 'Asia/Kolkata', now()),
    ('${OTHER}', 'https://c', 'a', 'b', 'Not/AZone', now())`);
  expect(await run(3)).toEqual(['due']); // the other person's broken time zone stops only theirs
  expect((await db.query('select * from net.calls')).rows).toEqual([{ body: { action: 'due' } }]);
  expect(await run(0)).toEqual([]); // this minute was already checked
  expect(await run(600)).toEqual(['due']); // after an outage, old ones are skipped

  await db.exec('delete from tasks');
  await saveHabit(habit('walk', { type: 'daily' }));
  await saveHabit(habit('read', { type: 'daily' }));
  await db.exec(`update habits set remind_at = to_char((now() - interval '1 min') at time zone 'Asia/Kolkata', 'HH24:MI'), updated_at = 1,
    schedules = '[{"from": "2020-01-01", "schedule": {"type": "daily"}}]'`);
  await db.exec(`insert into habit_logs (user_id, id, space, habit_id, date, created_at, updated_at) values
    ('${ME}', 'x', 'personal', 'read', ((now() - interval '1 min') at time zone 'Asia/Kolkata')::date, 0, 0)`);
  expect(await run(3)).toEqual(['walk']); // "read" is ticked
});
