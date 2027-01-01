import {
  addDays, daysInMonth, formatShort, formatTime, shiftMonth, startOfWeek, weekdayIndex, type DateKey,
} from './dates';
import type { Space } from './tasks';

export type Schedule =
  | { type: 'daily' }
  /** 0 = Monday ... 6 = Sunday */
  | { type: 'weekdays'; days: number[] }
  | { type: 'weekly'; times: number }
  /** Uses the last day of shorter months. */
  | { type: 'monthly'; day: number };

export type HabitColour = 'teal' | 'purple' | 'amber' | 'coral';

export type Habit = {
  id: string;
  space: Space;
  name: string;
  colour: HabitColour;
  icon: string;
  /** Oldest first. Each applies from its day until the next one, so edits never change the past. */
  schedules: { from: DateKey; schedule: Schedule }[];
  /** Paused from `from` until the day before `to`. `to` is null while still paused. */
  pauses: { from: DateKey; to: DateKey | null }[];
  remindAt: string | null;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
};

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

/** The days a habit was ticked. */
export type DoneDays = ReadonlySet<DateKey>;

export type Unit = 'day' | 'week' | 'month';

/** One chance to keep a habit: a scheduled day, a week, or the days from one monthly date to the next. */
export type Period = {
  unit: Unit;
  start: DateKey;
  end: DateKey;
  target: number;
  /** Cut short by a new habit, a schedule change or a pause, so missing it does not break a streak. */
  excused: boolean;
};

const FOREVER = '9999-12-31';
const min = (a: DateKey, b: DateKey) => (a < b ? a : b);
const max = (a: DateKey, b: DateKey) => (a > b ? a : b);

const unitOf = (schedule: Schedule): Unit =>
  schedule.type === 'weekly' ? 'week' : schedule.type === 'monthly' ? 'month' : 'day';

export const currentSchedule = (habit: Habit): Schedule => habit.schedules.at(-1)!.schedule;
export const firstDay = (habit: Habit): DateKey => habit.schedules[0]!.from;

export const isPausedOn = (habit: Habit, date: DateKey) =>
  habit.pauses.some((p) => p.from <= date && (p.to === null || date < p.to));

const overlapsPause = (habit: Habit, start: DateKey, end: DateKey) =>
  habit.pauses.some((p) => p.from <= end && (p.to === null || p.to > start));

/** The monthly due date in the month containing `month`. */
export function monthlyDueDate(month: DateKey, day: number): DateKey {
  const days = daysInMonth(month);
  return days[Math.min(day, days.length) - 1]!;
}

/** Every period that starts on or before `upTo`, oldest first. */
export function periodsUpTo(habit: Habit, upTo: DateKey): Period[] {
  const periods: Period[] = [];

  habit.schedules.forEach(({ from, schedule }, i) => {
    const next = habit.schedules[i + 1];
    const until = next ? addDays(next.from, -1) : FOREVER;
    const last = min(until, upTo);
    const unit = unitOf(schedule);
    const push = (start: DateKey, end: DateKey, target: number, cut: boolean) =>
      periods.push({ unit, start, end, target, excused: cut || overlapsPause(habit, start, end) });

    if (schedule.type === 'weekly') {
      for (let week = startOfWeek(from); week <= last; week = addDays(week, 7)) {
        const start = max(week, from);
        const end = min(addDays(week, 6), until);
        push(start, end, schedule.times, start !== week || end !== addDays(week, 6));
      }
    } else if (schedule.type === 'monthly') {
      for (let month = shiftMonth(from, 0); month <= last; month = shiftMonth(month, 1)) {
        const due = monthlyDueDate(month, schedule.day);
        if (due < from || due > last) continue;
        const end = addDays(monthlyDueDate(shiftMonth(month, 1), schedule.day), -1);
        push(due, min(end, until), 1, end > until);
      }
    } else {
      for (let day = from; day <= last; day = addDays(day, 1)) {
        if (schedule.type === 'daily' || schedule.days.includes(weekdayIndex(day))) push(day, day, 1, false);
      }
    }
  });

  return periods;
}

/** The period covering a day, if the habit is scheduled then. */
export function periodOn(habit: Habit, date: DateKey): Period | null {
  const period = periodsUpTo(habit, date).at(-1);
  return period && date <= period.end ? period : null;
}

export function countIn(done: DoneDays, start: DateKey, end: DateKey): number {
  let count = 0;
  for (const day of done) if (day >= start && day <= end) count++;
  return count;
}

const isKept = (period: Period, done: DoneDays) => countIn(done, period.start, period.end) >= period.target;

/** Whether to list the habit on a day. Once ticked it stays for that day, so it can be unticked. */
export function isDueOn(habit: Habit, done: DoneDays, date: DateKey): boolean {
  if (habit.deletedAt !== null || isPausedOn(habit, date)) return false;
  const period = periodOn(habit, date);
  return period !== null && (done.has(date) || !isKept(period, done));
}

/** Whether a day can be ticked or unticked in the calendar. */
export function canTick(habit: Habit, done: DoneDays, date: DateKey, today: DateKey): boolean {
  if (date > today) return false;
  return done.has(date) || (!isPausedOn(habit, date) && periodOn(habit, date) !== null);
}

/**
 * Periods kept in a row. The current period never breaks a streak until it ends.
 * Changing between daily, weekly and monthly starts a new count, as the units differ.
 */
export function currentStreak(habit: Habit, done: DoneDays, today: DateKey): number {
  const unit = unitOf(currentSchedule(habit));
  let streak = 0;
  for (const period of periodsUpTo(habit, today).reverse()) {
    if (period.unit !== unit) break;
    if (isKept(period, done)) streak++;
    else if (!period.excused && period.end < today) break;
  }
  return streak;
}

export const streakUnit = (habit: Habit): Unit => unitOf(currentSchedule(habit));

export type DayState = 'done' | 'missed' | 'none';

export function dayState(habit: Habit, done: DoneDays, date: DateKey, today: DateKey): DayState {
  if (done.has(date)) return 'done';
  const period = date < today ? periodOn(habit, date) : null;
  if (!period || period.unit === 'week' || period.excused || period.start !== date) return 'none';
  return period.end < today && !isKept(period, done) ? 'missed' : 'none';
}

/** Text for the second number on the habit page, such as "28 of 31" and "kept in Dec". */
export function monthSummary(habit: Habit, done: DoneDays, month: DateKey, today: DateKey) {
  const days = daysInMonth(month);
  const start = days[0]!;
  const end = days.at(-1)!;
  if (streakUnit(habit) === 'week') {
    return { value: String(countIn(done, start, end)), label: 'times done in' };
  }
  const periods = periodsUpTo(habit, min(end, today)).filter((p) => p.unit !== 'week' && p.start >= start);
  const kept = periods.filter((p) => isKept(p, done)).length;
  const missed = periods.filter((p) => !isKept(p, done) && !p.excused && p.end < today).length;
  return { value: `${kept} of ${kept + missed}`, label: 'kept in' };
}

const sameSchedule = (a: Schedule, b: Schedule) => JSON.stringify(a) === JSON.stringify(b);

/** Applies a new schedule from today, leaving earlier days as they were. */
export function changeSchedule(habit: Habit, schedule: Schedule, today: DateKey): Habit['schedules'] {
  const last = habit.schedules.at(-1)!;
  if (sameSchedule(last.schedule, schedule)) return habit.schedules;
  // A new weekly target covers the whole current week, so ticks already made still count.
  const bothWeekly = last.schedule.type === 'weekly' && schedule.type === 'weekly';
  const from = bothWeekly ? max(startOfWeek(today), last.from) : today;
  return [...habit.schedules.filter((s) => s.from < from), { from, schedule }];
}

export function pause(habit: Habit, today: DateKey): Habit['pauses'] {
  return isPausedOn(habit, today) ? habit.pauses : [...habit.pauses, { from: today, to: null }];
}

export function resume(habit: Habit, today: DateKey): Habit['pauses'] {
  return habit.pauses
    .map((p) => (p.to === null ? { ...p, to: today } : p))
    .filter((p) => p.to === null || p.from < p.to);
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function describeSchedule(schedule: Schedule): string {
  switch (schedule.type) {
    case 'daily':
      return 'Daily';
    case 'weekdays': {
      const names = [...schedule.days].sort((a, b) => a - b).map((d) => DAY_NAMES[d]!);
      return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : (names[0] ?? '');
    }
    case 'weekly':
      return schedule.times === 1 ? 'Once a week' : `${schedule.times} times a week`;
    case 'monthly':
      return `Monthly, day ${schedule.day}`;
  }
}

/** "2 of 3", for habits with a weekly target. */
export function weekProgress(habit: Habit, done: DoneDays, date: DateKey): string | null {
  const period = periodOn(habit, date);
  return period?.unit === 'week' ? `${countIn(done, period.start, period.end)} of ${period.target}` : null;
}

/** The small text under a habit on Today and Tomorrow. */
export function dueDetail(habit: Habit, done: DoneDays, date: DateKey): string {
  const parts: string[] = [];
  const progress = weekProgress(habit, done, date);
  if (progress) parts.push(`${progress} this week`);
  const period = periodOn(habit, date);
  if (period?.unit === 'month' && period.start < date && !done.has(date)) {
    parts.push(`Due since ${formatShort(period.start)}`);
  }
  if (habit.remindAt) parts.push(formatTime(habit.remindAt));
  return parts.join(', ');
}
