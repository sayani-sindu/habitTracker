import { Check } from 'lucide-react';
import { setHabitDone } from '../data/habits';
import type { DateKey } from '../domain/dates';
import type { Habit } from '../domain/habits';

export function HabitTick({ habit, date, done }: { habit: Habit; date: DateKey; done: boolean }) {
  return (
    <button
      type="button"
      className="habit-tick"
      role="checkbox"
      aria-checked={done}
      aria-label={habit.name}
      onClick={() => void setHabitDone(habit, date, !done)}
    >
      <span>{done ? <Check size={13} strokeWidth={3} aria-hidden /> : null}</span>
    </button>
  );
}
