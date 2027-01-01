import { addDays, type DateKey } from './dates';

export type Space = 'work' | 'personal';

export type Task = {
  id: string;
  space: Space;
  title: string;
  /** The day the task is planned for. */
  date: DateKey;
  /** Local time "HH:MM", or null for no reminder. */
  remindAt: string | null;
  /** The day it was ticked, or null while it is open. */
  doneOn: DateKey | null;
  /** The day it was dropped from the lists, or null. */
  droppedOn: DateKey | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
};

const inSpace = (tasks: Task[], space: Space) =>
  tasks.filter((t) => t.space === space && t.deletedAt === null && t.droppedOn === null);

const byCreated = (a: Task, b: Task) => a.createdAt - b.createdAt || a.id.localeCompare(b.id);
const byDate = (a: Task, b: Task) => a.date.localeCompare(b.date) || byCreated(a, b);

/** Planned for today, plus older tasks that were ticked today so they can still be unticked. */
export function todayTasks(tasks: Task[], space: Space, today: DateKey): Task[] {
  return inSpace(tasks, space)
    .filter((t) =>
      t.date === today ? t.doneOn === null || t.doneOn === today : t.date < today && t.doneOn === today,
    )
    .sort(byCreated);
}

/** Unfinished tasks from earlier days, oldest first. */
export function leftoverTasks(tasks: Task[], space: Space, today: DateKey): Task[] {
  return inSpace(tasks, space)
    .filter((t) => t.date < today && t.doneOn === null)
    .sort(byDate);
}

export function tomorrowTasks(tasks: Task[], space: Space, today: DateKey): Task[] {
  const tomorrow = addDays(today, 1);
  return inSpace(tasks, space)
    .filter((t) => t.date === tomorrow)
    .sort(byCreated);
}

/** Open tasks after tomorrow, plus any ticked today so they can still be unticked. */
export function upcomingTasks(tasks: Task[], space: Space, today: DateKey): Task[] {
  const tomorrow = addDays(today, 1);
  return inSpace(tasks, space)
    .filter((t) => t.date > tomorrow && (t.doneOn === null || t.doneOn === today))
    .sort(byDate);
}

export function leftoverLabel(date: DateKey, today: DateKey, format: (key: DateKey) => string): string {
  return date === addDays(today, -1) ? 'Left from yesterday' : `Left from ${format(date)}`;
}
