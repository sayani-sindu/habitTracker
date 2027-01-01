import { beforeEach, expect, it } from 'vitest';
import { db } from '../src/data/db';
import type { Remote } from '../src/data/remote';
import { clearDevice, setOwner, syncOnce } from '../src/data/sync';
import { addTask, editTask, listTasks } from '../src/data/tasks';
import type { Rows, TableName } from '../src/data/write';

/** Behaves like supabase/schema.sql: the newest change wins and every save gets a new rev. */
class FakeRemote implements Remote {
  rows = new Map<string, { row: Rows[TableName]; rev: number }>();
  rev = 0;
  pushes = 0;
  onPush?: () => Promise<void>;

  save(table: TableName, row: Rows[TableName]) {
    const key = `${table}:${row.id}`;
    const old = this.rows.get(key);
    if (!old || row.updatedAt > old.row.updatedAt) this.rows.set(key, { row, rev: ++this.rev });
  }
  async pull<K extends TableName>(table: K, rev: number) {
    return [...this.rows]
      .filter(([key, r]) => key.startsWith(`${table}:`) && r.rev > rev)
      .map(([, r]) => r as { row: Rows[K]; rev: number })
      .sort((a, b) => a.rev - b.rev)
      .slice(0, 2); // small pages, to test paging
  }
  async push<K extends TableName>(table: K, rows: Rows[K][]) {
    this.pushes++;
    for (const row of rows) this.save(table, row);
    await this.onPush?.();
  }
}

let remote: FakeRemote;
const sync = () => syncOnce(remote, 'me');
const onlyTask = async () => (await listTasks('work'))[0]!;

beforeEach(async () => {
  remote = new FakeRemote();
  await clearDevice();
  await setOwner('me');
});

it('sends changes once, then has nothing waiting', async () => {
  await addTask({ space: 'work', title: 'A', date: '2027-01-01' });
  expect(await db.outbox.count()).toBe(1);
  await sync();
  expect(await db.outbox.count()).toBe(0);
  await sync();
  expect(remote.pushes).toBe(1);
});

it('restores everything on a new device, over several pages', async () => {
  for (const title of ['A', 'B', 'C', 'D', 'E']) await addTask({ space: 'work', title, date: '2027-01-01' });
  await sync();
  await clearDevice();
  await setOwner('me');
  await sync();
  expect((await listTasks('work')).map((t) => t.title).sort()).toEqual(['A', 'B', 'C', 'D', 'E']);
});

it('keeps the newest edit, whichever device made it', async () => {
  await addTask({ space: 'work', title: 'A', date: '2027-01-01' });
  await sync();
  const task = await onlyTask();

  await editTask(task.id, { ...task, title: 'mine, older' });
  remote.save('tasks', { ...task, title: 'theirs, newer', updatedAt: Date.now() + 60_000 });
  await sync();
  expect((await onlyTask()).title).toBe('theirs, newer');
  expect(await db.outbox.count()).toBe(0);

  const latest = await onlyTask();
  await editTask(task.id, { ...latest, title: 'mine, newest' }); // later, even though our clock is behind
  await sync();
  expect(remote.rows.get(`tasks:${task.id}`)!.row).toMatchObject({ title: 'mine, newest' });
});

it('keeps an edit made while it was sending', async () => {
  await addTask({ space: 'work', title: 'A', date: '2027-01-01' });
  const task = await onlyTask();
  remote.onPush = async () => {
    remote.onPush = undefined;
    await editTask(task.id, { ...task, title: 'edited' });
  };
  await sync();
  expect(await db.outbox.count()).toBe(1);
  await sync();
  expect(remote.rows.get(`tasks:${task.id}`)!.row).toMatchObject({ title: 'edited' });
});

it('keeps changes waiting when the server fails', async () => {
  await addTask({ space: 'work', title: 'A', date: '2027-01-01' });
  remote.onPush = async () => { throw new Error('down'); };
  await expect(sync()).rejects.toThrow('down');
  expect(await db.outbox.count()).toBe(1);
});

it('does not put data back after logging out during a sync', async () => {
  remote.save('tasks', { ...({} as Rows['tasks']), id: 'x', space: 'work', updatedAt: 1 });
  const pull = remote.pull.bind(remote);
  remote.pull = async (table, rev) => {
    const rows = await pull(table, rev);
    await clearDevice();
    return rows;
  };
  await expect(sync()).rejects.toThrow('Logged out');
  expect(await db.tasks.count()).toBe(0);
});
