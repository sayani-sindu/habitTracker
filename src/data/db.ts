import Dexie, { type EntityTable, type Transaction } from 'dexie';
import { toDateKey, type DateKey } from '../domain/dates';
import type { Habit } from '../domain/habits';
import type { DayNote } from '../domain/history';
import type { Space, Task } from '../domain/tasks';
import { sampleHabits } from './samples';

/** One tick of a habit on one day. The id is `habitId:date`, so a day can only be ticked once. */
export type HabitLog = {
  id: string;
  habitId: string;
  space: Space;
  date: DateKey;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
};

export const db = new Dexie('daybook') as Dexie & {
  tasks: EntityTable<Task, 'id'>;
  habits: EntityTable<Habit, 'id'>;
  habitLogs: EntityTable<HabitLog, 'id'>;
  notes: EntityTable<DayNote, 'id'>;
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

// Runs instead of the upgrade when the app is opened for the first time.
db.on('populate', addSamples);
