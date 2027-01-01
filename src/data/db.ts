import Dexie, { type EntityTable } from 'dexie';
import type { Task } from '../domain/tasks';

export const db = new Dexie('daybook') as Dexie & {
  tasks: EntityTable<Task, 'id'>;
};

db.version(1).stores({
  tasks: 'id, space, updatedAt',
});
