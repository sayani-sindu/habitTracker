import { Flame, Plus } from 'lucide-react';
import { HabitIcon } from '../components/HabitIcon';
import type { DateKey } from '../domain/dates';
import {
  currentSchedule, currentStreak, describeSchedule, isPausedOn, streakUnit, weekProgress, type DoneDays, type Habit,
} from '../domain/habits';

type Props = {
  habits: Habit[];
  doneDays: (habitId: string) => DoneDays;
  today: DateKey;
  onOpen: (id: string) => void;
  onNew: () => void;
};

export function HabitsScreen({ habits, doneDays, today, onOpen, onNew }: Props) {
  const active = habits.filter((h) => !isPausedOn(h, today));
  const paused = habits.filter((h) => isPausedOn(h, today));

  const row = (habit: Habit, isPaused: boolean) => {
    const days = doneDays(habit.id);
    const progress = weekProgress(habit, days, today);
    const streak = currentStreak(habit, days, today);
    return (
      <li key={habit.id} className="habit" data-colour={isPaused ? 'paused' : habit.colour}>
        <button type="button" className="habit-text" onClick={() => onOpen(habit.id)}>
          <HabitIcon name={habit.icon} />
          <span>
            {habit.name}
            <small>{describeSchedule(currentSchedule(habit))}</small>
          </span>
          {isPaused ? (
            <em>Paused</em>
          ) : progress ? (
            <em>{progress}</em>
          ) : streak > 0 ? (
            <em aria-label={`${streak} ${streakUnit(habit)} streak`}>
              <Flame size={16} aria-hidden /> {streak}
            </em>
          ) : null}
        </button>
      </li>
    );
  };

  return (
    <>
      {active.length ? <ul className="cards">{active.map((h) => row(h, false))}</ul> : null}
      {!habits.length ? <p className="hint">No habits here yet.</p> : null}
      {paused.length ? (
        <section>
          <h2>Paused</h2>
          <ul className="cards">{paused.map((h) => row(h, true))}</ul>
        </section>
      ) : null}
      <button type="button" className="primary new-habit" onClick={onNew}>
        <Plus size={18} aria-hidden /> New habit
      </button>
    </>
  );
}
