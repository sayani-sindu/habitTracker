import type { DateKey } from '../domain/dates';
import type { Space, Task } from '../domain/tasks';
import { db } from './db';
import { write } from './write';

export const listTasks = (space: Space) => db.tasks.where('space').equals(space).toArray();

/** Saves what `planTasks` made, all or nothing. More than one means a daily task, which shares a series id. */
export async function addTasks(space: Space, planned: { title: string; date: DateKey }[], remindAt: string | null = null): Promise<void> {
  const series = crypto.randomUUID();
  const now = Date.now();
  await db.transaction('rw', db.tasks, db.outbox, async () => {
    for (const { title, date } of planned) {
      const id = planned.length > 1 ? `${series}:${date}` : series;
      await write('tasks', id, () => ({
        id, space, title, date, remindAt,
        doneOn: null, droppedOn: null, createdAt: now, updatedAt: now, deletedAt: null,
      }));
    }
  });
}

type Changes = Partial<Pick<Task, 'title' | 'date' | 'remindAt' | 'doneOn' | 'droppedOn' | 'deletedAt'>>;

const patch = (id: string, changes: Changes) =>
  write('tasks', id, (task) => (task ? { ...task, ...changes } : null));

export const editTask = (id: string, changes: Pick<Task, 'title' | 'date' | 'remindAt'>) =>
  patch(id, { ...changes, title: changes.title.trim() });

export const moveTask = (id: string, date: DateKey) => patch(id, { date });

export const setTaskDone = (id: string, doneOn: DateKey | null) => patch(id, { doneOn });

export const dropTask = (id: string, today: DateKey) => patch(id, { droppedOn: today });
export const restoreDropped = (id: string) => patch(id, { droppedOn: null });

const patchAll = (ids: string[], changes: Changes) =>
  db.transaction('rw', db.tasks, db.outbox, async () => {
    for (const id of ids) await patch(id, changes);
  });

export const remindTasks = (ids: string[], remindAt: string | null) => patchAll(ids, { remindAt });
export const deleteTasks = (ids: string[]) => patchAll(ids, { deletedAt: Date.now() });
export const restoreTasks = (ids: string[]) => patchAll(ids, { deletedAt: null });
