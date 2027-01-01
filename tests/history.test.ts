import { expect, it } from 'vitest';
import { historyDays, historyLabel, weekSummary } from '../src/domain/history';
import type { Habit, Schedule } from '../src/domain/habits';
import type { Task } from '../src/domain/tasks';

const today = '2027-01-01'; // Friday; the week starts on 28 December
let n = 0;
const task = (over: Partial<Task>): Task => ({
  id: String(++n), space: 'personal', title: 'x', date: today, remindAt: null, doneOn: null, droppedOn: null,
  createdAt: n, updatedAt: n, deletedAt: null, ...over,
});
const habit = (id: string, schedule: Schedule, over: Partial<Habit> = {}): Habit => ({
  id, space: 'personal', name: id, colour: 'teal', icon: 'sun', schedules: [{ from: '2026-12-01', schedule }],
  pauses: [], remindAt: null, createdAt: 0, updatedAt: 0, deletedAt: null, ...over,
});
const ticks = (map: Record<string, string[]>) => (id: string) => new Set(map[id] ?? []);

it('groups by the day things were done, newest first', () => {
  const tasks = [
    task({ title: 'late', date: '2026-12-20', doneOn: '2026-12-31' }),
    task({ title: 'open' }),
    task({ title: 'deleted', doneOn: today, deletedAt: 1 }),
    task({ title: 'dropped', date: '2026-12-20', droppedOn: today }),
  ];
  const days = historyDays(
    tasks, [habit('h', { type: 'daily' })], ticks({ h: ['2026-12-31', '2026-12-29'] }),
    new Map([['2026-12-30', 'Slow day']]), today,
  );
  expect(days.map((d) => d.date)).toEqual([today, '2026-12-31', '2026-12-30', '2026-12-29']);
  expect(days[0]).toMatchObject({ tasks: [], habits: [], note: '' });
  expect(days[1]!.tasks.map((t) => t.title)).toEqual(['late']);
  expect(days[2]!.note).toBe('Slow day');
});

it('keeps past ticks of a deleted habit, but leaves it out of the summary', () => {
  const gone = [habit('h', { type: 'daily' }, { deletedAt: 1 })];
  const done = ticks({ h: ['2026-12-31'] });
  expect(historyDays([], gone, done, new Map(), today)[1]!.habits).toHaveLength(1);
  expect(weekSummary([], gone, done, today)).toMatchObject({ kept: 0, due: 0 });
});

it('counts only this week, Monday to Sunday', () => {
  const tasks = ['2026-12-27', '2026-12-28', today].map((doneOn) => task({ doneOn }));
  expect(weekSummary(tasks, [], ticks({}), today)).toMatchObject({ start: '2026-12-28', tasksDone: 2 });
  expect(weekSummary(tasks, [], ticks({}), '2027-01-04').tasksDone).toBe(0);
});

it('counts daily habits, without counting today against you until it ends', () => {
  const habits = [habit('h', { type: 'daily' })];
  const done = ticks({ h: ['2026-12-28', '2026-12-29', '2026-12-31'] });
  expect(weekSummary([], habits, done, today)).toMatchObject({ kept: 3, due: 4 });
  expect(weekSummary([], habits, done, '2027-01-02')).toMatchObject({ kept: 3, due: 5 });
});

it('counts a weekly habit once its target is met', () => {
  const habits = [habit('h', { type: 'weekly', times: 2 })];
  expect(weekSummary([], habits, ticks({ h: ['2026-12-28'] }), today)).toMatchObject({ kept: 0, due: 0 });
  expect(weekSummary([], habits, ticks({ h: ['2026-12-28', today] }), today)).toMatchObject({ kept: 1, due: 1 });
});

it('counts a monthly habit in the week it was done, or the week it ran out', () => {
  const habits = [habit('h', { type: 'monthly', day: 1 })];
  expect(weekSummary([], habits, ticks({ h: ['2026-12-30'] }), today)).toMatchObject({ kept: 1, due: 1 });
  expect(weekSummary([], habits, ticks({ h: ['2026-12-10'] }), today)).toMatchObject({ kept: 0, due: 0 });
  expect(weekSummary([], habits, ticks({}), today)).toMatchObject({ kept: 0, due: 1 });
});

it('labels days', () => {
  expect(historyLabel(today, today)).toBe('Today, Fri 1 Jan');
  expect(historyLabel('2026-12-31', today)).toBe('Thu 31 Dec');
  expect(historyLabel('2026-01-02', today)).toBe('Fri 2 Jan 2026');
});
