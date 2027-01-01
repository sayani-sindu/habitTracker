import { db } from './db';
import type { Remote } from './remote';
import { SYNCED_TABLES, type Rows, type TableName } from './write';

const BATCH = 500;

const getMeta = async (key: string) => (await db.meta.get(key))?.value;
export const getOwner = async () => (await getMeta('owner')) as string | undefined;
export const setOwner = (userId: string) => db.meta.put({ key: 'owner', value: userId });
export const getLastSynced = async () => ((await getMeta('lastSynced')) as number | undefined) ?? null;

/** Stops a sync that is still running after logging out from putting data back. */
async function checkOwner(userId: string): Promise<void> {
  if ((await getOwner()) !== userId) throw new Error('Logged out during sync');
}

async function pull<K extends TableName>(remote: Remote, table: K, userId: string): Promise<void> {
  const cursorKey = `rev:${table}`;
  for (;;) {
    const changes = await remote.pull(table, ((await getMeta(cursorKey)) as number | undefined) ?? 0);
    if (!changes.length) return;
    await db.transaction('rw', db.table(table), db.outbox, db.meta, async () => {
      await checkOwner(userId);
      for (const { row } of changes) {
        const local = (await db.table(table).get(row.id)) as Rows[K] | undefined;
        // The newest change wins. On a tie the server does, so every device agrees.
        if (local && local.updatedAt > row.updatedAt) continue;
        await db.table(table).put(row);
        await db.outbox.delete(`${table}:${row.id}`);
      }
      await db.meta.put({ key: cursorKey, value: changes.at(-1)!.rev });
    });
  }
}

async function push<K extends TableName>(remote: Remote, table: K, userId: string): Promise<void> {
  const queued = await db.outbox.where('table').equals(table).toArray();
  for (let i = 0; i < queued.length; i += BATCH) {
    const rows = (await db.table(table).bulkGet(queued.slice(i, i + BATCH).map((q) => q.id)))
      .filter((row): row is Rows[K] => row !== undefined);
    await checkOwner(userId);
    if (rows.length) await remote.push(table, rows);
    await db.transaction('rw', db.outbox, async () => {
      for (const row of rows) {
        const entry = await db.outbox.get(`${table}:${row.id}`);
        // Keep it queued if it was edited again while being sent.
        if (entry?.updatedAt === row.updatedAt) await db.outbox.delete(entry.key);
      }
    });
  }
}

/** Gets other devices' changes, then sends ours. Safe to repeat if it fails part way. */
export async function syncOnce(remote: Remote, userId: string): Promise<void> {
  for (const table of SYNCED_TABLES) await pull(remote, table, userId);
  for (const table of SYNCED_TABLES) await push(remote, table, userId);
  await db.transaction('rw', db.meta, async () => {
    await checkOwner(userId);
    await db.meta.put({ key: 'lastSynced', value: Date.now() });
  });
}

/** Removes everything from this device. Used when logging out. */
export async function clearDevice(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear();
  });
}
