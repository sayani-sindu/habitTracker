import { addDays, formatShort, parseDateKey, startOfWeek, type DateKey } from './dates';
import { countIn, isDueOn, isPausedOn, periodsUpTo, type DoneDays, type Habit, type Period } from './habits';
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

export type HabitState = 'done' | 'missed' | 'due';
export type CalendarDay = { date: DateKey; tasks: Task[]; habits: { habit: Habit; state: HabitState }[] };

type DoneDaysOf = (habitId: string) => DoneDays;

const kept = (tasks: Task[]) => tasks.filter((t) => t.deletedAt === null && t.droppedOn === null);
const doneTasks = (tasks: Task[]) => kept(tasks).filter((t) => t.doneOn !== null);

/**
 * What belongs to each of `dates`, which are in order. A task is on the day it was done, or the day
 * it is planned for while open. Ticks of deleted habits stay, because they still happened.
 * Habits with a weekly target have no fixed days, so they only show when ticked and while due today.
 */
export function calendarDays(
  tasks: Task[], habits: Habit[], doneDays: DoneDaysOf, dates: DateKey[], today: DateKey,
): CalendarDay[] {
  const days = new Map(dates.map((date): [DateKey, CalendarDay] => [date, { date, tasks: [], habits: [] }]));

  for (const task of kept(tasks)) days.get(task.doneOn ?? task.date)?.tasks.push(task);
  for (const day of days.values()) day.tasks.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));

  for (const habit of habits) {
    const done = doneDays(habit.id);
    const add = (date: DateKey, state: HabitState) => days.get(date)?.habits.push({ habit, state });
    for (const date of done) add(date, 'done');
    if (habit.deletedAt !== null) continue;
    if (!done.has(today) && isDueOn(habit, done, today)) add(today, 'due');
    for (const period of periodsUpTo(habit, dates.at(-1)!)) {
      const { start, end, unit, target, excused } = period;
      if (!days.has(start) || unit === 'week' || start === today || done.has(start)) continue;
      if (start > today) {
        if (!isPausedOn(habit, start)) add(start, 'due');
      } else if (end < today && !excused && countIn(done, start, end) < target) add(start, 'missed');
    }
  }
  return [...days.values()];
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
  let keptCount = 0;
  let missed = 0;
  for (const habit of habits) {
    if (habit.deletedAt !== null) continue;
    const done = doneDays(habit.id);
    for (const period of periodsUpTo(habit, today)) {
      if (period.end < start) continue;
      const day = keptOn(period, done);
      if (day !== null) keptCount += inWeek(day) ? 1 : 0;
      else if (!period.excused && period.end < today) missed++;
    }
  }
  return { start, tasksDone: doneTasks(tasks).filter((t) => inWeek(t.doneOn!)).length, kept: keptCount, due: keptCount + missed };
}

/** "Today, Fri 1 Jan" or "Thu 31 Dec", with the year once it could be unclear. */
export function dayLabel(date: DateKey, today: DateKey): string {
  if (date === today) return `Today, ${formatShort(date)}`;
  return date < addDays(today, -300) ? `${formatShort(date)} ${parseDateKey(date).getFullYear()}` : formatShort(date);
}
