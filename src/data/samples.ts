import type { DateKey } from '../domain/dates';
import type { Habit } from '../domain/habits';

type Sample = Pick<Habit, 'name' | 'colour' | 'icon'> & { schedule: Habit['schedules'][number]['schedule'] };

const SAMPLES: Sample[] = [
  { name: 'Morning skincare', colour: 'teal', icon: 'droplet', schedule: { type: 'daily' } },
  { name: 'Night skincare', colour: 'purple', icon: 'moon', schedule: { type: 'daily' } },
  { name: 'Hair care', colour: 'coral', icon: 'scissors', schedule: { type: 'weekdays', days: [2, 6] } },
  { name: 'My project', colour: 'amber', icon: 'lightbulb', schedule: { type: 'weekly', times: 3 } },
  { name: 'Review budget', colour: 'teal', icon: 'wallet', schedule: { type: 'monthly', day: 1 } },
];

/**
 * Fixed ids and a zero `updatedAt` mean a second device gets the same five habits,
 * and edits made elsewhere always win over these defaults when syncing.
 */
export const sampleHabits = (today: DateKey): Habit[] =>
  SAMPLES.map(({ schedule, ...rest }, i) => ({
    ...rest,
    id: `00000000-0000-4000-8000-00000000000${i + 1}`,
    space: 'personal',
    schedules: [{ from: today, schedule }],
    pauses: [],
    remindAt: null,
    createdAt: i,
    updatedAt: 0,
    deletedAt: null,
  }));
