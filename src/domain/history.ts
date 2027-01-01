import { addDays, formatShort, parseDateKey, startOfWeek, type DateKey } from './dates';
import { periodsUpTo, type DoneDays, type Habit, type Period } from './habits';
import type { Space, Task } from './tasks';

export type DayNote = {
  /** `space:date`, so each space has at most one note a day. */
  id: string;
  space: Space;
  date: DateKey;
  text: string;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
};

export type HistoryDay = { date: DateKey; tasks: Task[]; habits: Habit[]; note: string };

type DoneDaysOf = (habitId: string) => DoneDays;

/** Done tasks. Dropping or deleting a task takes it out of the record. */
const doneTasks = (tasks: Task[]) =>
  tasks.filter((t) => t.doneOn !== null && t.deletedAt === null && t.droppedOn === null);

/**
 * Days with something ticked or noted, newest first. Today is always included so it can be noted.
 * Ticks of deleted habits stay, because they still happened.
 */
export function historyDays(
  tasks: Task[], habits: Habit[], doneDays: DoneDaysOf, notes: ReadonlyMap<DateKey, string>, today: DateKey,
): HistoryDay[] {
  const days = new Map<DateKey, HistoryDay>();
  const at = (date: DateKey) => {
    const day = days.get(date) ?? { date, tasks: [], habits: [], note: notes.get(date) ?? '' };
    days.set(date, day);
    return day;
  };
  at(today);
  for (const date of notes.keys()) at(date);
  for (const task of doneTasks(tasks)) at(task.doneOn!).tasks.push(task);
  for (const habit of habits) for (const date of doneDays(habit.id)) at(date).habits.push(habit);

  const sorted = [...days.values()].sort((a, b) => b.date.localeCompare(a.date));
  for (const day of sorted) day.tasks.sort((a, b) => a.createdAt - b.createdAt);
  return sorted;
}

/** The day the target was reached, or null if it was not. */
function keptOn(period: Period, done: DoneDays): DateKey | null {
  const ticks = [...done].filter((d) => d >= period.start && d <= period.end).sort();
  return ticks[period.target - 1] ?? null;
}

/**
 * This week so far. A habit counts as kept on the day its target is reached, and as missed once
 * its day, week or month has ended. Ones still open, such as tonight's, do not count against you.
 */
export function weekSummary(tasks: Task[], habits: Habit[], doneDays: DoneDaysOf, today: DateKey) {
  const start = startOfWeek(today);
  const end = addDays(start, 6);
  const inWeek = (date: DateKey) => date >= start && date <= end;
  let kept = 0;
  let missed = 0;
  for (const habit of habits) {
    if (habit.deletedAt !== null) continue;
    const done = doneDays(habit.id);
    for (const period of periodsUpTo(habit, today)) {
      if (period.end < start) continue;
      const day = keptOn(period, done);
      if (day !== null) kept += inWeek(day) ? 1 : 0;
      else if (!period.excused && period.end < today) missed++;
    }
  }
  return { start, tasksDone: doneTasks(tasks).filter((t) => inWeek(t.doneOn!)).length, kept, due: kept + missed };
}

/** "Today, Fri 1 Jan" or "Thu 31 Dec", with the year once it could be unclear. */
export function historyLabel(date: DateKey, today: DateKey): string {
  if (date === today) return `Today, ${formatShort(date)}`;
  return date < addDays(today, -300) ? `${formatShort(date)} ${parseDateKey(date).getFullYear()}` : formatShort(date);
}
