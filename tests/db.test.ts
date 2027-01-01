import Dexie from 'dexie';
import { expect, it } from 'vitest';

it('keeps existing tasks and adds sample habits when upgrading from version 1', async () => {
  const old = new Dexie('daybook');
  old.version(1).stores({ tasks: 'id, space, updatedAt' });
  await old.table('tasks').add({ id: 't1', space: 'work', title: 'Keep me', updatedAt: 1 });
  old.close();

  const { db } = await import('../src/data/db');
  expect((await db.tasks.toArray()).map((t) => t.title)).toEqual(['Keep me']);
  expect(await db.habits.count()).toBe(5);
  expect(await db.outbox.count()).toBe(6); // all waiting to be sent

  const { listDoneDays, listHabits, setHabitDone } = await import('../src/data/habits');
  const habit = (await listHabits('personal'))[0]!;
  await setHabitDone(habit, '2027-01-01', true);
  await setHabitDone(habit, '2027-01-01', true);
  expect(await db.habitLogs.count()).toBe(1);
  await setHabitDone(habit, '2027-01-01', false);
  expect((await listDoneDays('personal')).size).toBe(0);
  expect(await listHabits('work')).toEqual([]);
});
