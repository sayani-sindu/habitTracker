import type { Habit, Schedule } from '../src/domain/habits';
import type { Task } from '../src/domain/tasks';

let n = 0;
export const task = (over: Partial<Task>): Task => ({
  id: String(++n), space: 'personal', title: 'x', date: '2027-01-01', remindAt: null, doneOn: null,
  droppedOn: null, createdAt: n, updatedAt: n, deletedAt: null, ...over,
});
export const habit = (id: string, schedule: Schedule, over: Partial<Habit> = {}): Habit => ({
  id, space: 'personal', name: id, colour: 'teal', icon: 'sun', schedules: [{ from: '2026-12-01', schedule }],
  pauses: [], remindAt: null, createdAt: 0, updatedAt: 0, deletedAt: null, ...over,
});
