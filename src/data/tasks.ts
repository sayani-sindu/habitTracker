import type { DateKey } from '../domain/dates';
import type { Space, Task } from '../domain/tasks';
import { db } from './db';

export const listTasks = (space: Space) => db.tasks.where('space').equals(space).toArray();

export async function addTask(input: { space: Space; title: string; date: DateKey }): Promise<void> {
  const title = input.title.trim();
  if (!title) return;
  const now = Date.now();
  await db.tasks.add({
    id: crypto.randomUUID(),
    space: input.space,
    title,
    date: input.date,
    remindAt: null,
    doneOn: null,
    droppedOn: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  });
}

type Changes = Partial<Pick<Task, 'title' | 'date' | 'remindAt' | 'doneOn' | 'droppedOn' | 'deletedAt'>>;

const patch = async (id: string, changes: Changes): Promise<void> => {
  await db.tasks.update(id, { ...changes, updatedAt: Date.now() });
};

export const editTask = (id: string, changes: Pick<Task, 'title' | 'date' | 'remindAt'>) =>
  patch(id, { ...changes, title: changes.title.trim() });

export const moveTask = (id: string, date: DateKey) => patch(id, { date });

export const toggleTask = (task: Task, today: DateKey) =>
  patch(task.id, { doneOn: task.doneOn === null ? today : null });

export const dropTask = (id: string, today: DateKey) => patch(id, { droppedOn: today });
export const restoreDropped = (id: string) => patch(id, { droppedOn: null });

export const deleteTask = (id: string) => patch(id, { deletedAt: Date.now() });
export const restoreDeleted = (id: string) => patch(id, { deletedAt: null });
