import type { BackupData } from '../domain/backup';
import { db } from './db';
import { SYNCED_TABLES, write } from './write';

const tables = [db.tasks, db.habits, db.habitLogs, db.notes];

const readAll = async (): Promise<BackupData> => ({
  tasks: await db.tasks.toArray(),
  habits: await db.habits.toArray(),
  habitLogs: await db.habitLogs.toArray(),
  notes: await db.notes.toArray(),
});

/**
 * Makes this the current data, as new changes, so other devices receive it too. Records that are
 * not in it are marked deleted rather than removed, or the server would bring them back.
 */
async function writeAll(data: BackupData): Promise<void> {
  const now = Date.now();
  for (const table of SYNCED_TABLES) {
    const rows = new Map<string, BackupData[typeof table][number]>(data[table].map((row) => [row.id, row]));
    for (const row of rows.values()) await write(table, row.id, () => row);
    for (const { id, deletedAt } of await db.table(table).toArray()) {
      if (!rows.has(id) && deletedAt === null) await write(table, id, (row) => (row ? { ...row, deletedAt: now } : null));
    }
  }
}

/** Every record in both spaces, read at one moment. */
export const exportAll = () => db.transaction('r', tables, readAll);

/**
 * Replaces everything and keeps a copy of what was there, so it can be undone.
 * It is one transaction: if any part fails, nothing changes.
 */
export const importAll = (data: BackupData) =>
  db.transaction('rw', [...tables, db.outbox, db.safetyCopies], async () => {
    await db.safetyCopies.put({ id: 'before-import', savedAt: Date.now(), data: await readAll() });
    await writeAll(data);
  });

export const getSafetyCopy = async () => (await db.safetyCopies.get('before-import')) ?? null;

export const undoImport = () =>
  db.transaction('rw', [...tables, db.outbox, db.safetyCopies], async () => {
    const copy = await db.safetyCopies.get('before-import');
    if (!copy) return;
    await writeAll(copy.data);
    await db.safetyCopies.delete('before-import');
  });
