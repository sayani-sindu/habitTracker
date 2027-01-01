import { expect, it } from 'vitest';
import {
  dailyTasks, leftoverTasks, planTasks, savingsTotal, todayTasks, tomorrowTasks, upcomingTasks, type Task,
} from '../src/domain/tasks';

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

it('plans savings that match the day of the year', () => {
  const year = planTasks('Save', '2027-01-01', '2027-12-31', 'savings');
  expect(year).toHaveLength(365);
  expect(year[0]).toEqual({ title: 'Save ₹1', date: '2027-01-01' });
  expect(year[15]).toEqual({ title: 'Save ₹16', date: '2027-01-16' });
  expect(year[364]).toEqual({ title: 'Save ₹365', date: '2027-12-31' });
  expect(savingsTotal('2027-01-01', '2027-12-31')).toBe(66_795);
  expect(savingsTotal('2027-01-03', '2027-01-05')).toBe(12);
  expect(planTasks('Save', '2028-12-31', '2028-12-31', 'savings')[0]!.title).toBe('Save ₹366');
  expect(planTasks('Walk', today, '2027-01-03', 'daily').map((t) => t.title)).toEqual(['Walk', 'Walk', 'Walk']);
  expect(planTasks('Walk', today, '2027-01-03', 'once')).toHaveLength(1);
});

it('shows a daily task as one line, and its days as normal tasks', () => {
  const all = planTasks('Save', '2026-12-31', '2027-01-04', 'savings').map((t) => task({ ...t, id: `s:${t.date}` }));
  expect(leftoverTasks(all, 'personal', today)).toHaveLength(1);
  expect(todayTasks(all, 'personal', today)).toHaveLength(1);
  expect(tomorrowTasks(all, 'personal', today)).toHaveLength(1);
  expect(upcomingTasks(all, 'personal', today)).toEqual([]);
  expect(dailyTasks(all, 'personal', today)).toMatchObject([{ series: 's', title: 'Save ₹1 to ₹4', until: '2027-01-04' }]);
  expect(dailyTasks(all, 'personal', today)[0]!.openIds).toHaveLength(4);
  expect(dailyTasks(all, 'work', today)).toEqual([]);
  expect(dailyTasks(all, 'personal', '2027-01-04')).toEqual([]); // the last day is an ordinary task
});
