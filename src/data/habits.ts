import type { DateKey } from '../domain/dates';
import { changeSchedule, pause, resume, type Habit, type Schedule } from '../domain/habits';
import type { Space } from '../domain/tasks';
import { db } from './db';
import { write } from './write';

/** Includes deleted habits, which the calendar still needs for their past ticks. */
export const listHabits = (space: Space) => db.habits.where('space').equals(space).sortBy('createdAt');

export async function listDoneDays(space: Space): Promise<Map<string, Set<DateKey>>> {
  const logs = await db.habitLogs.where('space').equals(space).toArray();
  const days = new Map<string, Set<DateKey>>();
  for (const log of logs) {
    if (log.deletedAt !== null) continue;
    const set = days.get(log.habitId) ?? new Set();
    days.set(log.habitId, set.add(log.date));
  }
  return days;
}

export type HabitFields = Pick<Habit, 'name' | 'colour' | 'icon' | 'remindAt'> & { schedule: Schedule };

export async function addHabit(space: Space, { schedule, ...fields }: HabitFields, today: DateKey): Promise<void> {
  const id = crypto.randomUUID();
  const now = Date.now();
  await write('habits', id, () => ({
    ...fields,
    name: fields.name.trim(),
    id,
    space,
    schedules: [{ from: today, schedule }],
    pauses: [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  }));
}

/** Works from the saved habit, so a change never overwrites a newer one. */
const change = (id: string, next: (habit: Habit) => Partial<Habit>) =>
  write('habits', id, (habit) => (habit ? { ...habit, ...next(habit) } : null));

export const editHabit = (id: string, { schedule, ...fields }: HabitFields, today: DateKey) =>
  change(id, (habit) => ({
    ...fields,
    name: fields.name.trim(),
    schedules: changeSchedule(habit, schedule, today),
  }));

export const pauseHabit = (id: string, today: DateKey) => change(id, (h) => ({ pauses: pause(h, today) }));
export const resumeHabit = (id: string, today: DateKey) => change(id, (h) => ({ pauses: resume(h, today) }));
export const deleteHabit = (id: string) => change(id, () => ({ deletedAt: Date.now() }));
export const restoreHabit = (id: string) => change(id, () => ({ deletedAt: null }));

export async function setHabitDone(habit: Habit, date: DateKey, done: boolean): Promise<void> {
  const id = `${habit.id}:${date}`;
  const now = Date.now();
  await write('habitLogs', id, (existing) => {
    if (!existing && !done) return null;
    return {
      id,
      habitId: habit.id,
      space: habit.space,
      date,
      createdAt: done ? now : existing!.createdAt,
      updatedAt: now,
      deletedAt: done ? null : now,
    };
  });
}
