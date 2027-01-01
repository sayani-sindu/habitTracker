import { Check } from 'lucide-react';
import { setHabitDone } from '../data/habits';
import type { DateKey } from '../domain/dates';
import { dueDetail, type DoneDays, type Habit } from '../domain/habits';
import { HabitIcon } from './HabitIcon';

type Props = {
  title: string;
  habits: Habit[];
  doneDays: (habitId: string) => DoneDays;
  date: DateKey;
  tickable?: boolean;
  onOpen: (id: string) => void;
};

/** Habits due on a day. Tomorrow's are a preview, so they have no tick. */
export function DueHabits({ title, habits, doneDays, date, tickable, onOpen }: Props) {
  if (!habits.length) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul className="cards">
        {habits.map((habit) => {
          const days = doneDays(habit.id);
          const done = days.has(date);
          const detail = dueDetail(habit, days, date);
          return (
            <li key={habit.id} className="habit" data-colour={habit.colour}>
              <button
                type="button"
                className="habit-text"
                aria-label={`Open ${habit.name}`}
                onClick={() => onOpen(habit.id)}
              >
                <HabitIcon name={habit.icon} />
                <span>
                  {habit.name}
                  {detail ? <small>{detail}</small> : null}
                </span>
              </button>
              {tickable ? (
                <button
                  type="button"
                  className="habit-tick"
                  role="checkbox"
                  aria-checked={done}
                  aria-label={habit.name}
                  onClick={() => void setHabitDone(habit, date, !done)}
                >
                  <span>{done ? <Check size={16} strokeWidth={3} aria-hidden /> : null}</span>
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
