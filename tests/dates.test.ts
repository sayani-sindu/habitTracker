import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addDays, daysInMonth, formatShort, formatTime, msUntilNextDay, nextMonday, shiftMonth, startOfWeek, toDateKey, dayOfYear, weeksOfMonth,
} from '../src/domain/dates';

const originalTZ = process.env.TZ;
afterEach(() => { process.env.TZ = originalTZ; });

describe.each(['Asia/Kolkata', 'America/New_York', 'Pacific/Auckland'])('dates in %s', (tz) => {
  beforeEach(() => { process.env.TZ = tz; });

  it('uses the local day just before and after midnight', () => {
    expect(toDateKey(new Date(2027, 0, 1, 0, 1))).toBe('2027-01-01');
    expect(toDateKey(new Date(2027, 0, 1, 23, 59))).toBe('2027-01-01');
  });

  it('steps through every day of the year once, across clock changes', () => {
    let key = '2027-01-01';
    const seen = new Set<string>();
    for (let i = 0; i < 365; i++) { seen.add(key); key = addDays(key, 1); }
    expect(seen.size).toBe(365);
    expect(key).toBe('2028-01-01');
  });
});

it('differs from UTC in the early morning in India', () => {
  process.env.TZ = 'Asia/Kolkata';
  const date = new Date('2026-12-31T20:00:00Z'); // 1:30 am on 1 January in India
  expect(toDateKey(date)).toBe('2027-01-01');
});

it('crosses months, years and leap days', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
});

it('starts weeks on Monday', () => {
  expect(startOfWeek('2027-01-01')).toBe('2026-12-28');
  expect(startOfWeek('2027-01-03')).toBe('2026-12-28');
  expect(startOfWeek('2027-01-04')).toBe('2027-01-04');
  expect(nextMonday('2027-01-03')).toBe('2027-01-04');
  expect(nextMonday('2027-01-04')).toBe('2027-01-11');
});

it('handles months', () => {
  expect(daysInMonth('2027-02-14')).toHaveLength(28);
  expect(shiftMonth('2027-01-31', 1)).toBe('2027-02-01');
  expect(shiftMonth('2027-01-31', -1)).toBe('2026-12-01');
});

it('counts the time left in a day', () => {
  expect(msUntilNextDay(new Date(2027, 0, 1, 23, 59, 59, 0))).toBe(1000);
});

it('formats for display', () => {
  expect(formatShort('2027-01-01')).toBe('Fri 1 Jan');
  expect([formatTime('00:05'), formatTime('12:00'), formatTime('18:00')]).toEqual(['12:05 am', '12:00 pm', '6:00 pm']);
});

it('numbers the days of a year, and covers a month in whole weeks', () => {
  expect(['2027-01-01', '2027-07-01', '2027-12-31', '2028-12-31'].map(dayOfYear)).toEqual([1, 182, 365, 366]);
  const january = weeksOfMonth('2027-01-16');
  expect([january[0], january.at(-1), january.length]).toEqual(['2026-12-28', '2027-01-31', 35]);
  expect(weeksOfMonth('2027-02-01')).toHaveLength(28);
});
