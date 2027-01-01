import { describe, expect, it } from 'vitest';
import { addDays } from '../src/domain/dates';
import {
  canTick, changeSchedule, currentStreak, dayState, describeSchedule, isDueOn, monthlyDueDate, monthSummary, pause,
  resume, weekProgress, type Habit, type Schedule,
} from '../src/domain/habits';
import { habit as makeHabit } from './make';

const habit = (schedule: Schedule, from = '2026-12-01', over: Partial<Habit> = {}) =>
  makeHabit('h', schedule, { schedules: [{ from, schedule }], ...over });
const run = (from: string, to: string) => {
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  return days;
};
const done = (...days: string[]) => new Set(days);

describe('daily', () => {
  const h = habit({ type: 'daily' });

  it('matches the wireframe: 12 day streak, 28 of 31 in December', () => {
    const days = new Set(run('2026-12-01', '2027-01-01'));
    for (const missed of ['2026-12-06', '2026-12-13', '2026-12-20']) days.delete(missed);
    expect(currentStreak(h, days, '2027-01-01')).toBe(12);
    expect(monthSummary(h, days, '2026-12-01', '2027-01-01').value).toBe('28 of 31');
    expect(dayState(h, days, '2026-12-06', '2027-01-01')).toBe('missed');
    expect(dayState(h, days, '2026-12-07', '2027-01-01')).toBe('done');
  });

  it('is not broken by today until today ends', () => {
    const days = done('2026-12-30', '2026-12-31');
    expect(currentStreak(h, days, '2027-01-01')).toBe(2);
    expect(dayState(h, days, '2027-01-01', '2027-01-01')).toBe('none');
    expect(currentStreak(h, days, '2027-01-02')).toBe(0);
  });

  it('stays listed once ticked, and is hidden when deleted', () => {
    expect(isDueOn(h, done('2027-01-01'), '2027-01-01')).toBe(true);
    expect(isDueOn({ ...h, deletedAt: 1 }, done(), '2027-01-01')).toBe(false);
  });
});

describe('specific weekdays', () => {
  const h = habit({ type: 'weekdays', days: [2, 6] }); // Wed, Sun

  it('is due only on those days', () => {
    const due = run('2026-12-28', '2027-01-03').filter((d) => isDueOn(h, done(), d));
    expect(due).toEqual(['2026-12-30', '2027-01-03']);
  });

  it('is not broken by days in between, but is by a missed one', () => {
    const days = done('2026-12-23', '2026-12-27', '2026-12-30');
    expect(currentStreak(h, days, '2027-01-02')).toBe(3);
    expect(currentStreak(h, days, '2027-01-03')).toBe(3);
    expect(currentStreak(h, days, '2027-01-04')).toBe(0);
  });

  it('cannot be ticked on other days or in the future', () => {
    expect(canTick(h, done(), '2026-12-29', '2027-01-01')).toBe(false);
    expect(canTick(h, done(), '2026-12-30', '2027-01-01')).toBe(true);
    expect(canTick(h, done(), '2027-01-03', '2027-01-01')).toBe(false);
  });
});

describe('times a week', () => {
  const h = habit({ type: 'weekly', times: 3 }, '2026-12-14');

  it('shows until the target is met, then returns on Monday', () => {
    const days = done('2026-12-28', '2026-12-29', '2026-12-31');
    expect(isDueOn(h, done('2026-12-28', '2026-12-29'), '2026-12-31')).toBe(true);
    expect(isDueOn(h, days, '2026-12-31')).toBe(true); // so it can be unticked
    expect(isDueOn(h, days, '2027-01-01')).toBe(false);
    expect(isDueOn(h, days, '2027-01-04')).toBe(true);
    expect(weekProgress(h, days, '2027-01-01')).toBe('3 of 3');
    expect(weekProgress(h, days, '2027-01-04')).toBe('0 of 3');
  });

  it('counts weeks, and the current week does not break it', () => {
    const days = done('2026-12-14', '2026-12-15', '2026-12-16', '2026-12-21', '2026-12-22', '2026-12-27', '2026-12-28');
    expect(currentStreak(h, days, '2027-01-03')).toBe(2);
    expect(currentStreak(h, days, '2027-01-04')).toBe(0);
  });

  it('forgives a first week that started late', () => {
    const late = habit({ type: 'weekly', times: 3 }, '2026-12-26');
    const days = done('2026-12-28', '2026-12-29', '2026-12-30');
    expect(currentStreak(late, days, '2027-01-01')).toBe(1);
  });
});

describe('monthly', () => {
  const h = habit({ type: 'monthly', day: 31 }, '2026-12-01');

  it('uses the last day of shorter months', () => {
    expect(monthlyDueDate('2027-02-01', 31)).toBe('2027-02-28');
    expect(monthlyDueDate('2028-02-01', 30)).toBe('2028-02-29');
    expect(monthlyDueDate('2027-04-01', 31)).toBe('2027-04-30');
  });

  it('shows from the due day until done', () => {
    expect(isDueOn(h, done(), '2026-12-30')).toBe(false);
    expect(isDueOn(h, done(), '2026-12-31')).toBe(true);
    expect(isDueOn(h, done(), '2027-01-15')).toBe(true);
    expect(isDueOn(h, done('2027-01-15'), '2027-01-16')).toBe(false);
    expect(isDueOn(h, done('2027-01-15'), '2027-01-31')).toBe(true);
  });

  it('counts late months as kept and breaks when the next one is due', () => {
    const days = done('2027-01-15', '2027-02-02');
    expect(currentStreak(h, days, '2027-02-27')).toBe(2);
    expect(currentStreak(h, days, '2027-03-30')).toBe(2);
    expect(currentStreak(h, days, '2027-03-31')).toBe(0);
    expect(dayState(h, days, '2027-02-28', '2027-03-31')).toBe('missed');
  });
});

describe('pausing', () => {
  it('hides the habit and never breaks the streak', () => {
    const h = habit({ type: 'daily' });
    const days = done(...run('2026-12-01', '2026-12-10'));
    const paused = { ...h, pauses: pause(h, '2026-12-11') };
    expect(isDueOn(paused, days, '2026-12-11')).toBe(false);
    expect(currentStreak(paused, days, '2027-01-01')).toBe(10);

    const back = { ...paused, pauses: resume(paused, '2027-01-01') };
    expect(isDueOn(back, days, '2027-01-01')).toBe(true);
    expect(currentStreak(back, done(...days, '2027-01-01'), '2027-01-01')).toBe(11);
    expect(currentStreak(back, days, '2027-01-02')).toBe(0);
  });

  it('forgives a week that was partly paused', () => {
    const h = habit({ type: 'weekly', times: 3 }, '2026-12-14', { pauses: [{ from: '2026-12-22', to: '2026-12-26' }] });
    const days = done('2026-12-14', '2026-12-15', '2026-12-16', '2026-12-28', '2026-12-29', '2026-12-30');
    expect(currentStreak(h, days, '2027-01-04')).toBe(2);
  });

  it('leaves nothing behind when resumed the same day', () => {
    const h = habit({ type: 'daily' });
    expect(resume({ ...h, pauses: pause(h, '2027-01-01') }, '2027-01-01')).toEqual([]);
  });
});

describe('changing the schedule', () => {
  it('keeps earlier days on the old schedule', () => {
    const h = habit({ type: 'weekdays', days: [2, 6] });
    const days = done('2026-12-23', '2026-12-27', '2026-12-30');
    const daily = { ...h, schedules: changeSchedule(h, { type: 'daily' }, '2027-01-01') };
    expect(currentStreak(daily, days, '2027-01-01')).toBe(3);
    expect(isDueOn(daily, days, '2027-01-01')).toBe(true);
  });

  it('counts ticks already made when the weekly target changes', () => {
    const h = habit({ type: 'weekly', times: 3 }, '2026-12-14');
    const more = { ...h, schedules: changeSchedule(h, { type: 'weekly', times: 4 }, '2026-12-31') };
    expect(weekProgress(more, done('2026-12-28', '2026-12-29'), '2026-12-31')).toBe('2 of 4');
  });

  it('replaces a change made the same day, and ignores no change', () => {
    const h = habit({ type: 'daily' }, '2027-01-01');
    expect(changeSchedule(h, { type: 'monthly', day: 5 }, '2027-01-01')).toHaveLength(1);
    expect(changeSchedule(h, { type: 'daily' }, '2027-01-09')).toBe(h.schedules);
  });

  it('starts a new count when the unit changes', () => {
    const h = habit({ type: 'daily' });
    const weekly = { ...h, schedules: changeSchedule(h, { type: 'weekly', times: 2 }, '2026-12-28') };
    expect(currentStreak(weekly, done(...run('2026-12-01', '2026-12-29')), '2027-01-01')).toBe(1);
  });
});

it('describes schedules', () => {
  expect(describeSchedule({ type: 'weekdays', days: [6, 2] })).toBe('Wed and Sun');
  expect(describeSchedule({ type: 'weekdays', days: [0, 2, 4] })).toBe('Mon, Wed and Fri');
  expect(describeSchedule({ type: 'weekly', times: 1 })).toBe('Once a week');
});

it('leaves days alone that come before a mid-week change to a weekly target', () => {
  const changed = habit({ type: 'daily' }, '2027-01-01', { schedules: [
    { from: '2027-01-01', schedule: { type: 'daily' } }, { from: '2027-02-10', schedule: { type: 'weekly', times: 2 } },
  ] });
  expect(dayState(changed, new Set(), '2027-02-08', '2027-02-12')).toBe('missed');
  expect(dayState(changed, new Set(), '2027-02-10', '2027-02-12')).toBe('none');
});
