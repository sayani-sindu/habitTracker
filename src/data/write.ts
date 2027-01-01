import type { Habit, HabitLog } from '../domain/habits';
import type { DayNote } from '../domain/calendar';
import type { Task } from '../domain/tasks';
import { db } from './db';

/** Everything that is copied to the server. */
export type Rows = { tasks: Task; habits: Habit; habitLogs: HabitLog; notes: DayNote };
export type TableName = keyof Rows;
export const SYNCED_TABLES = ['tasks', 'habits', 'habitLogs', 'notes'] as const satisfies TableName[];

export const outboxEntry = (table: TableName, row: { id: string; updatedAt: number }) => ({
  key: `${table}:${row.id}`,
  table,
  id: row.id,
  updatedAt: row.updatedAt,
});

/**
 * The only way to change a synced record. Saves it on the phone and queues it for the server
 * together, so a change is never saved without being queued. `next` may return null for no change.
 */
export async function write<K extends TableName>(
  table: K,
  id: string,
  next: (existing: Rows[K] | undefined) => Rows[K] | null,
): Promise<void> {
  await db.transaction('rw', db.table(table), db.outbox, async () => {
    const existing = (await db.table(table).get(id)) as Rows[K] | undefined;
    const row = next(existing);
    if (!row) return;
    // Always later than the version it replaces, even if the phone's clock went backwards.
    const saved = { ...row, updatedAt: Math.max(Date.now(), (existing?.updatedAt ?? 0) + 1) };
    await db.table(table).put(saved);
    await db.outbox.put(outboxEntry(table, saved));
  });
}
