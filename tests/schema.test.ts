// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';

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
  const schema = readFileSync('supabase/schema.sql', 'utf8');
  await db.exec(schema);
  await db.exec(schema); // safe to run twice
}, 30_000);

it('has access rules on every table', async () => {
  const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
    `select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'`,
  );
  expect(rows.map((r) => r.relname).sort()).toEqual(['habit_logs', 'habits', 'notes', 'push_keys', 'push_subscriptions', 'tasks']);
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
    await expect(as(role, ME, 'select * from push_keys')).rejects.toThrow(/permission denied/);
  }
});
