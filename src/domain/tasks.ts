import { addDays, dayOfYear, type DateKey } from './dates';

export type Space = 'work' | 'personal';

export type Task = {
  /** A daily task is one record for each day, with the id `series:date`. */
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

/** What the days of a daily task share, or null for a task that happens once. */
const seriesOf = (task: Task): string | null => /^(.+):\d{4}-\d\d-\d\d$/.exec(task.id)?.[1] ?? null;

/**
 * Open tasks after tomorrow, plus any ticked today so they can still be unticked.
 * Daily tasks are left out, as they would fill the list. See `dailyTasks`.
 */
export function upcomingTasks(tasks: Task[], space: Space, today: DateKey): Task[] {
  const tomorrow = addDays(today, 1);
  return inSpace(tasks, space)
    .filter((t) => t.date > tomorrow && seriesOf(t) === null && (t.doneOn === null || t.doneOn === today))
    .sort(byDate);
}

export type Daily = { series: string; title: string; until: DateKey; remindAt: string | null; openIds: string[] };

/** Each daily task that still has days after today, as one line. `openIds` are the days from today on. */
export function dailyTasks(tasks: Task[], space: Space, today: DateKey): Daily[] {
  const groups = new Map<string, Task[]>();
  for (const task of inSpace(tasks, space).sort(byDate)) {
    const series = seriesOf(task);
    if (series && task.doneOn === null && task.date >= today) groups.set(series, [...(groups.get(series) ?? []), task]);
  }
  return [...groups].filter(([, days]) => days.at(-1)!.date > today).map(([series, days]) => {
    const first = days[0]!.title;
    const last = days.at(-1)!;
    const amount = / (₹\d+)$/.exec(last.title)?.[1];
    return {
      series,
      title: amount && first !== last.title ? `${first} to ${amount}` : first,
      until: last.date,
      remindAt: last.remindAt,
      openIds: days.map((t) => t.id),
    };
  });
}

/** `savings` adds an amount that matches the day of the year: ₹1 on 1 January, ₹365 on 31 December. */
export type Repeat = 'once' | 'daily' | 'savings';

/** The tasks to save for one entry in the New task panel. */
export function planTasks(title: string, from: DateKey, until: DateKey, repeat: Repeat): { title: string; date: DateKey }[] {
  if (repeat === 'once') return [{ title, date: from }];
  const days: { title: string; date: DateKey }[] = [];
  for (let date = from; date <= until; date = addDays(date, 1)) {
    days.push({ date, title: repeat === 'savings' ? `${title} ₹${dayOfYear(date)}` : title });
  }
  return days;
}

/** What a savings task adds up to if no day is missed. */
export function savingsTotal(from: DateKey, until: DateKey): number {
  const first = dayOfYear(from);
  const last = dayOfYear(until);
  return ((first + last) * (last - first + 1)) / 2;
}

export function leftoverLabel(date: DateKey, today: DateKey, format: (key: DateKey) => string): string {
  return date === addDays(today, -1) ? 'Left from yesterday' : `Left from ${format(date)}`;
}
