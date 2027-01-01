/** A calendar day in the device's local time, as "YYYY-MM-DD". Sorts as text. */
export type DateKey = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateKey(date: Date): DateKey {
  return `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateKey(key: DateKey): Date {
  const [y = 0, m = 1, d = 1] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(key: DateKey): number {
  return (parseDateKey(key).getDay() + 6) % 7;
}

export function startOfWeek(key: DateKey): DateKey {
  return addDays(key, -weekdayIndex(key));
}

/** The first Monday after the given day. */
export function nextMonday(key: DateKey): DateKey {
  return addDays(startOfWeek(key), 7);
}

/** Moves to the first day of a month, `months` away from the month containing `key`. */
export function shiftMonth(key: DateKey, months: number): DateKey {
  const date = parseDateKey(key);
  return toDateKey(new Date(date.getFullYear(), date.getMonth() + months, 1));
}

export function daysInMonth(key: DateKey): DateKey[] {
  const first = shiftMonth(key, 0);
  const date = parseDateKey(first);
  const count = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => addDays(first, i));
}

/** 1 for 1 January, 365 (or 366) for 31 December. */
export function dayOfYear(key: DateKey): number {
  const date = parseDateKey(key);
  // Rounded, because a clock change makes one day 23 or 25 hours long.
  return Math.round((date.getTime() - new Date(date.getFullYear(), 0, 1).getTime()) / 86_400_000) + 1;
}

export const endOfYear = (key: DateKey): DateKey => `${key.slice(0, 4)}-12-31`;

/** Whole weeks, Monday to Sunday, that cover the month containing `key`. */
export function weeksOfMonth(key: DateKey): DateKey[] {
  const first = startOfWeek(shiftMonth(key, 0));
  const end = nextMonday(addDays(shiftMonth(key, 1), -1));
  const days: DateKey[] = [];
  for (let day = first; day < end; day = addDays(day, 1)) days.push(day);
  return days;
}

export function msUntilNextDay(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** "Fri 1 Jan" */
export function formatShort(key: DateKey): string {
  const date = parseDateKey(key);
  return `${WEEKDAYS[weekdayIndex(key)]} ${date.getDate()} ${MONTHS[date.getMonth()]!.slice(0, 3)}`;
}

/** "January 2027" */
export function formatMonth(key: DateKey): string {
  const date = parseDateKey(key);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** "18:00" becomes "6:00 pm" */
export function formatTime(time: string): string {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`;
}
