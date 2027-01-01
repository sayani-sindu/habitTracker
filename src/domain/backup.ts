import { parseDateKey, toDateKey, type DateKey } from './dates';
import type { Habit, HabitLog, Schedule } from './habits';
import type { DayNote } from './calendar';
import type { Space, Task } from './tasks';

export type BackupData = { tasks: Task[]; habits: Habit[]; habitLogs: HabitLog[]; notes: DayNote[] };
export type Backup = { app: 'daybook'; version: 1; exportedAt: string; data: BackupData };

export const createBackup = (data: BackupData, now: Date): Backup => ({
  app: 'daybook',
  version: 1,
  exportedAt: now.toISOString(),
  data,
});

/** A problem to show to the person importing the file. */
export class BackupError extends Error {}

const bad = (what: string): never => {
  throw new BackupError(`This backup is damaged (${what}). Nothing was changed.`);
};

type Fields = Record<string, unknown>;

const object = (value: unknown, what: string): Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Fields) : bad(what);
const list = (value: unknown, what: string): unknown[] => (Array.isArray(value) ? value : bad(what));
const text = (value: unknown, what: string, max = 500): string =>
  typeof value === 'string' && value.length > 0 && value.length <= max ? value : bad(what);
const whole = (value: unknown, what: string, min: number, max: number): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : bad(what);
const time = (value: unknown, what: string): number => whole(value, what, 0, Number.MAX_SAFE_INTEGER);
const orNull = <T>(value: unknown, read: (value: unknown) => T): T | null => (value === null ? null : read(value));

const space = (value: unknown): Space => (value === 'work' || value === 'personal' ? value : bad('space'));

const day = (value: unknown): DateKey => {
  const key = typeof value === 'string' && /^2[01]\d\d-\d\d-\d\d$/.test(value) ? value : bad('date');
  return toDateKey(parseDateKey(key)) === key ? key : bad('date');
};

const clock = (value: unknown): string =>
  typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : bad('reminder');

const stamps = (row: Fields) => ({
  createdAt: time(row.createdAt, 'created time'),
  updatedAt: time(row.updatedAt, 'updated time'),
  deletedAt: orNull(row.deletedAt, (v) => time(v, 'deleted time')),
});

function readTask(value: unknown): Task {
  const row = object(value, 'task');
  return {
    id: text(row.id, 'task id'),
    space: space(row.space),
    title: text(row.title, 'task name'),
    date: day(row.date),
    remindAt: orNull(row.remindAt, clock),
    doneOn: orNull(row.doneOn, day),
    droppedOn: orNull(row.droppedOn, day),
    ...stamps(row),
  };
}

function readSchedule(value: unknown): Schedule {
  const row = object(value, 'schedule');
  switch (row.type) {
    case 'daily':
      return { type: 'daily' };
    case 'weekdays': {
      const days = [...new Set(list(row.days, 'weekdays').map((d) => whole(d, 'weekdays', 0, 6)))];
      return days.length ? { type: 'weekdays', days: days.sort((a, b) => a - b) } : bad('weekdays');
    }
    case 'weekly':
      return { type: 'weekly', times: whole(row.times, 'times a week', 1, 7) };
    case 'monthly':
      return { type: 'monthly', day: whole(row.day, 'day of the month', 1, 31) };
    default:
      return bad('schedule');
  }
}

function readHabit(value: unknown): Habit {
  const row = object(value, 'habit');
  const schedules = list(row.schedules, 'schedule').map((s) => {
    const entry = object(s, 'schedule');
    return { from: day(entry.from), schedule: readSchedule(entry.schedule) };
  });
  if (!schedules.length || schedules.some((s, i) => i > 0 && s.from <= schedules[i - 1]!.from)) bad('schedule');
  const pauses = list(row.pauses, 'pause').map((p) => {
    const entry = object(p, 'pause');
    return { from: day(entry.from), to: orNull(entry.to, day) };
  });
  const colour = row.colour;
  return {
    id: text(row.id, 'habit id'),
    space: space(row.space),
    name: text(row.name, 'habit name'),
    colour: colour === 'teal' || colour === 'purple' || colour === 'amber' || colour === 'coral' ? colour : bad('colour'),
    icon: text(row.icon, 'icon'),
    schedules,
    pauses,
    remindAt: orNull(row.remindAt, clock),
    ...stamps(row),
  };
}

/** Ids of ticks and notes are rebuilt from their parts, so they always match. */
function readLog(value: unknown, habits: Map<string, Habit>): HabitLog {
  const row = object(value, 'habit tick');
  const habit = habits.get(text(row.habitId, 'habit tick')) ?? bad('habit tick');
  const date = day(row.date);
  return { id: `${habit.id}:${date}`, habitId: habit.id, space: habit.space, date, ...stamps(row) };
}

function readNote(value: unknown): DayNote {
  const row = object(value, 'note');
  const noteSpace = space(row.space);
  const date = day(row.date);
  const times = stamps(row);
  return {
    id: `${noteSpace}:${date}`,
    space: noteSpace,
    date,
    text: times.deletedAt === null ? text(row.text, 'note') : '',
    ...times,
  };
}

function unique<T extends { id: string }>(rows: T[], what: string): T[] {
  return new Set(rows.map((r) => r.id)).size === rows.length ? rows : bad(`repeated ${what}`);
}

/** Checks every value before anything is saved. Throws a BackupError if the file cannot be used. */
export function readBackup(json: string): Backup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new BackupError('This file is not a Daybook backup.');
  }
  const file = typeof parsed === 'object' && parsed !== null ? (parsed as Fields) : {};
  if (file.app !== 'daybook') throw new BackupError('This file is not a Daybook backup.');
  if (typeof file.version === 'number' && file.version > 1) {
    throw new BackupError('This backup was made by a newer version of Daybook. Update the app and try again.');
  }
  if (file.version !== 1) bad('version');
  const exportedAt = text(file.exportedAt, 'export date');
  if (Number.isNaN(Date.parse(exportedAt))) bad('export date');

  const data = object(file.data, 'contents');
  const habits = unique(list(data.habits, 'habits').map(readHabit), 'habit');
  const byId = new Map(habits.map((h) => [h.id, h]));
  return {
    app: 'daybook',
    version: 1,
    exportedAt,
    data: {
      tasks: unique(list(data.tasks, 'tasks').map(readTask), 'task'),
      habits,
      habitLogs: unique(list(data.habitLogs, 'habit ticks').map((l) => readLog(l, byId)), 'habit tick'),
      notes: unique(list(data.notes, 'notes').map(readNote), 'note'),
    },
  };
}

/** "12 tasks, 5 habits and 1 note" */
export function describeBackup({ tasks, habits, notes }: BackupData): string {
  const count = (rows: { deletedAt: number | null }[], word: string) => {
    const n = rows.filter((r) => r.deletedAt === null).length;
    return `${n} ${word}${n === 1 ? '' : 's'}`;
  };
  return `${count(tasks, 'task')}, ${count(habits, 'habit')} and ${count(notes, 'note')}`;
}
