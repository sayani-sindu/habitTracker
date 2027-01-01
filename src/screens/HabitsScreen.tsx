import { Flame, Trash2 } from 'lucide-react';
import { HabitIcon } from '../components/HabitIcon';
import { HabitTick } from '../components/HabitTick';
import { Overview } from '../components/Overview';
import type { DateKey } from '../domain/dates';
import {
  currentStreak, dueDetail, isDueOn, isPausedOn, streakUnit, weekProgress, type DoneDays, type Habit,
} from '../domain/habits';

type Props = {
  habits: Habit[];
  doneDays: (habitId: string) => DoneDays;
  today: DateKey;
  /** Habits kept so far this week, out of those that could have been. */
  week: { kept: number; due: number };
  onOpen: (id: string) => void;
  onDelete: (habit: Habit) => void;
};

export function HabitsScreen({ habits, doneDays, today, week, onOpen, onDelete }: Props) {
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
        <button type="button" className="delete" aria-label={`Delete ${habit.name}`} onClick={() => onDelete(habit)}>
          <Trash2 size={17} aria-hidden />
        </button>
        {kind === 'due' ? <HabitTick habit={habit} date={today} done={days.has(today)} /> : null}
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
      {habits.length ? (
        <div className="side">
          <Overview
            counts={[
              { name: 'Today', word: 'done', none: 'None due', done: due.filter((h) => doneDays(h.id).has(today)).length, total: due.length },
              { name: 'This week', word: 'kept', none: 'None yet', done: week.kept, total: week.due },
            ]}
          />
        </div>
      ) : null}
      <div className="lists">
        {habits.length ? null : <p className="hint">No habits here yet. Use New habit to add one.</p>}
        {group('Due today', due, 'due')}
        {group('Not due today', notDue, 'later')}
        {group('Paused', paused, 'paused')}
      </div>
    </>
  );
}
