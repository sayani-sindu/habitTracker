import { expect, it } from 'vitest';
import { calendarDays, dayLabel, weekSummary } from '../src/domain/calendar';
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

const show = (tasks: Task[], habits: Habit[], done: Record<string, string[]>, dates: string[]) =>
  calendarDays(tasks, habits, ticks(done), dates, today).map((d) => [
    d.date.slice(5), ...d.tasks.map((t) => t.title), ...d.habits.map((h) => `${h.habit.id} ${h.state}`),
  ]);

it('puts a task on the day it was done, or planned for while open', () => {
  const tasks = [
    task({ title: 'late', date: '2026-12-20', doneOn: '2026-12-31' }),
    task({ title: 'open' }),
    task({ title: 'later', date: '2027-01-16' }),
    task({ title: 'deleted', doneOn: today, deletedAt: 1 }),
    task({ title: 'dropped', droppedOn: today }),
  ];
  expect(show(tasks, [], {}, ['2026-12-20', '2026-12-31', today, '2027-01-16']))
    .toEqual([['12-20'], ['12-31', 'late'], ['01-01', 'open'], ['01-16', 'later']]);
});

it('shows habits as done, missed or due', () => {
  const week = ['2026-12-30', '2026-12-31', today, '2027-01-02'];
  expect(show([], [habit('h', { type: 'daily' })], { h: ['2026-12-30'] }, week))
    .toEqual([['12-30', 'h done'], ['12-31', 'h missed'], ['01-01', 'h due'], ['01-02', 'h due']]);
  // A weekly target has no fixed days.
  expect(show([], [habit('h', { type: 'weekly', times: 3 })], { h: ['2026-12-30'] }, week))
    .toEqual([['12-30', 'h done'], ['12-31'], ['01-01', 'h due'], ['01-02']]);
  expect(show([], [habit('h', { type: 'monthly', day: 2 })], { h: ['2026-12-05'] }, ['2026-12-02', '2027-01-02', '2027-01-03']))
    .toEqual([['12-02'], ['01-02', 'h due'], ['01-03']]);
});

it('leaves out paused days, days before a habit began and all but the ticks of a deleted habit', () => {
  const week = ['2026-11-30', '2026-12-31', today, '2027-01-02'];
  expect(show([], [habit('h', { type: 'daily' }, { pauses: [{ from: '2026-12-31', to: null }] })], {}, week).flat())
    .toEqual(['11-30', '12-31', '01-01', '01-02']);
  expect(show([], [habit('h', { type: 'daily' }, { deletedAt: 1 })], { h: ['2026-12-31'] }, week))
    .toEqual([['11-30'], ['12-31', 'h done'], ['01-01'], ['01-02']]);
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
  expect(dayLabel(today, today)).toBe('Today, Fri 1 Jan');
  expect(dayLabel('2026-12-31', today)).toBe('Thu 31 Dec');
  expect(dayLabel('2026-01-02', today)).toBe('Fri 2 Jan 2026');
});
