import Dexie, { type EntityTable, type Transaction } from 'dexie';
import type { BackupData } from '../domain/backup';
import { toDateKey } from '../domain/dates';
import type { Habit, HabitLog } from '../domain/habits';
import type { DayNote } from '../domain/calendar';
import type { Task } from '../domain/tasks';
import { sampleHabits } from './samples';
import type { TableName } from './write';

/** What was here before the last import, so it can be undone. */
type SafetyCopy = { id: 'before-import'; savedAt: number; data: BackupData };

/** A record changed here and not yet sent to the server. */
type OutboxEntry = { key: string; table: TableName; id: string; updatedAt: number };

export const db = new Dexie('daybook') as Dexie & {
  tasks: EntityTable<Task, 'id'>;
  habits: EntityTable<Habit, 'id'>;
  habitLogs: EntityTable<HabitLog, 'id'>;
  notes: EntityTable<DayNote, 'id'>;
  safetyCopies: EntityTable<SafetyCopy, 'id'>;
  outbox: EntityTable<OutboxEntry, 'key'>;
  meta: EntityTable<{ key: string; value: string | number }, 'key'>;
};

db.version(1).stores({
  tasks: 'id, space, updatedAt',
});

const addSamples = (tx: Transaction) => tx.table('habits').bulkAdd(sampleHabits(toDateKey(new Date())));

db.version(2)
  .stores({
    habits: 'id, space, updatedAt',
    habitLogs: 'id, habitId, space, updatedAt',
  })
  .upgrade(addSamples);

db.version(3).stores({
  notes: 'id, space, updatedAt',
});

db.version(4).stores({
  safetyCopies: 'id',
});

/** A device that was logged out is empty. Safe for an existing account: the server's copies win. */
export async function ensureSamples(): Promise<void> {
  await db.transaction('rw', db.tables, async (tx) => {
    if (await db.habits.count()) return;
    await addSamples(tx);
    await queueAll(tx);
  });
}

/** Queues everything already on the device, so the first login sends it to the server. */
async function queueAll(tx: Transaction) {
  for (const table of ['tasks', 'habits', 'habitLogs', 'notes'] as const) {
    const rows = (await tx.table(table).toArray()) as { id: string; updatedAt: number }[];
    await tx.table('outbox').bulkPut(
      rows.map(({ id, updatedAt }) => ({ key: `${table}:${id}`, table, id, updatedAt })),
    );
  }
}

db.version(5)
  .stores({
    outbox: 'key, table',
    meta: 'key',
  })
  .upgrade(queueAll);

// Runs instead of the upgrades when the app is opened for the first time.
db.on('populate', async (tx) => {
  await addSamples(tx);
  await queueAll(tx);
});
