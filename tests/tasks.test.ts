import { expect, it } from 'vitest';
import { leftoverTasks, todayTasks, tomorrowTasks, upcomingTasks, type Task } from '../src/domain/tasks';

let n = 0;
const task = (over: Partial<Task>): Task => ({
  id: String(++n), space: 'personal', title: 'x', date: '2027-01-01', remindAt: null, doneOn: null,
  droppedOn: null, createdAt: n, updatedAt: n, deletedAt: null, ...over,
});
const today = '2027-01-01';

it('moves a task from Tomorrow to Today to leftover as days pass', () => {
  const all = [task({ date: '2027-01-02' })];
  expect(tomorrowTasks(all, 'personal', today)).toHaveLength(1);
  expect(todayTasks(all, 'personal', '2027-01-02')).toHaveLength(1);
  expect(tomorrowTasks(all, 'personal', '2027-01-02')).toHaveLength(0);
  expect(leftoverTasks(all, 'personal', '2027-01-03')).toHaveLength(1);
  expect(todayTasks(all, 'personal', '2027-01-03')).toHaveLength(0);
});

it('never mixes spaces', () => {
  const all = [task({ space: 'work' }), task({ space: 'work', date: '2026-12-31' })];
  expect(todayTasks(all, 'personal', today)).toEqual([]);
  expect(leftoverTasks(all, 'personal', today)).toEqual([]);
  expect(todayTasks(all, 'work', today)).toHaveLength(1);
});

it('hides dropped and deleted tasks everywhere', () => {
  for (const gone of [{ droppedOn: today }, { deletedAt: 1 }]) {
    for (const date of ['2026-12-31', today, '2027-01-02', '2027-01-09']) {
      const all = [task({ date, ...gone })];
      for (const list of [todayTasks, leftoverTasks, tomorrowTasks, upcomingTasks]) {
        expect(list(all, 'personal', today)).toEqual([]);
      }
    }
  }
});

it('shows a leftover in Today once ticked, only for that day', () => {
  const all = [task({ date: '2026-12-30', doneOn: today })];
  expect(leftoverTasks(all, 'personal', today)).toEqual([]);
  expect(todayTasks(all, 'personal', today)).toHaveLength(1);
  expect(todayTasks(all, 'personal', '2027-01-02')).toEqual([]);
});

it('sorts upcoming by date and leaves out tomorrow', () => {
  const all = [task({ date: '2027-01-09' }), task({ date: '2027-01-06' }), task({ date: '2027-01-02' })];
  expect(upcomingTasks(all, 'personal', today).map((t) => t.date)).toEqual(['2027-01-06', '2027-01-09']);
});
