import { Check, Flame, Plus } from 'lucide-react';
import { HabitIcon } from '../components/HabitIcon';
import { setHabitDone } from '../data/habits';
import type { DateKey } from '../domain/dates';
import {
  currentStreak, dueDetail, isDueOn, isPausedOn, streakUnit, weekProgress, type DoneDays, type Habit,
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
  const due = active.filter((h) => isDueOn(h, doneDays(h.id), today));
  const notDue = active.filter((h) => !due.includes(h));
  const paused = habits.filter((h) => isPausedOn(h, today));

  const row = (habit: Habit, kind: 'due' | 'later' | 'paused') => {
    const days = doneDays(habit.id);
    const progress = weekProgress(habit, days, today);
    const streak = currentStreak(habit, days, today);
    return (
      <li key={habit.id} className="habit" data-colour={kind === 'paused' ? 'paused' : habit.colour}>
        <button type="button" className="habit-text" onClick={() => onOpen(habit.id)}>
          <HabitIcon name={habit.icon} />
          <span>
            {habit.name}
            <small>{dueDetail(habit, days, today)}</small>
          </span>
          {kind === 'paused' ? (
            <em>Paused</em>
          ) : progress ? (
            <em>{progress}</em>
          ) : streak > 0 ? (
            <em aria-label={`${streak} ${streakUnit(habit)} streak`}>
              <Flame size={14} aria-hidden /> {streak}
            </em>
          ) : null}
        </button>
        {kind === 'due' ? (
          <button
            type="button"
            className="habit-tick"
            role="checkbox"
            aria-checked={days.has(today)}
            aria-label={habit.name}
            onClick={() => void setHabitDone(habit, today, !days.has(today))}
          >
            <span>{days.has(today) ? <Check size={13} strokeWidth={3} aria-hidden /> : null}</span>
          </button>
        ) : null}
      </li>
    );
  };

  const group = (title: string, items: Habit[], kind: 'due' | 'later' | 'paused') =>
    items.length ? (
      <section>
        <h2>{title}</h2>
        <ul className="cards">{items.map((h) => row(h, kind))}</ul>
      </section>
    ) : null;

  return (
    <>
      {habits.length ? null : <p className="hint">No habits here yet.</p>}
      {group('Due today', due, 'due')}
      {group('Not due today', notDue, 'later')}
      {group('Paused', paused, 'paused')}
      <button type="button" className="primary new-habit" onClick={onNew}>
        <Plus size={16} aria-hidden /> New habit
      </button>
    </>
  );
}
