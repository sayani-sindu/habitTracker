import type { DateKey } from '../domain/dates';
import { changeSchedule, pause, resume, type Habit, type Schedule } from '../domain/habits';
import type { Space } from '../domain/tasks';
import { db } from './db';

export async function listHabits(space: Space) {
  const habits = await db.habits.where('space').equals(space).sortBy('createdAt');
  return habits.filter((h) => h.deletedAt === null);
}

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
  const now = Date.now();
  await db.habits.add({
    ...fields,
    name: fields.name.trim(),
    id: crypto.randomUUID(),
    space,
    schedules: [{ from: today, schedule }],
    pauses: [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  });
}

/** Reads the saved habit first, so a change never overwrites a newer one. */
async function change(id: string, next: (habit: Habit) => Partial<Habit>): Promise<void> {
  await db.transaction('rw', db.habits, async () => {
    const habit = await db.habits.get(id);
    if (habit) await db.habits.put({ ...habit, ...next(habit), updatedAt: Date.now() });
  });
}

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
  await db.transaction('rw', db.habitLogs, async () => {
    const existing = await db.habitLogs.get(id);
    if (!existing && !done) return;
    await db.habitLogs.put({
      id,
      habitId: habit.id,
      space: habit.space,
      date,
      createdAt: done ? now : existing!.createdAt,
      updatedAt: now,
      deletedAt: done ? null : now,
    });
  });
}
