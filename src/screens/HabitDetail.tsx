import { useState } from 'react';
import { MonthGrid } from '../components/MonthGrid';
import { PageHeader } from '../components/PageHeader';
import { deleteHabit, pauseHabit, restoreHabit, resumeHabit, setHabitDone } from '../data/habits';
import { formatMonth, formatShort, shiftMonth, type DateKey } from '../domain/dates';
import {
  canTick, currentSchedule, currentStreak, dayState, describeSchedule, firstDay, isPausedOn, monthSummary, streakUnit,
  type DoneDays, type Habit,
} from '../domain/habits';

type Props = {
  habit: Habit;
  done: DoneDays;
  today: DateKey;
  back: string;
  notify: (text: string, undo?: () => void) => void;
  onBack: () => void;
  onEdit: () => void;
};

export function HabitDetail({ habit, done, today, back, notify, onBack, onEdit }: Props) {
  const [month, setMonth] = useState(shiftMonth(today, 0));
  const paused = isPausedOn(habit, today);
  const summary = monthSummary(habit, done, month, today);
  const schedule = describeSchedule(currentSchedule(habit));

  return (
    <>
      <PageHeader
        back={back}
        title={habit.name}
        detail={paused ? `${schedule}, paused` : schedule}
        onBack={onBack}
      />
      <main className="content habit-page">
        <div className="stats">
          <div data-colour="teal">
            <strong>{currentStreak(habit, done, today)}</strong>
            {streakUnit(habit)} streak
          </div>
          <div data-colour="purple">
            <strong>{summary.value}</strong>
            {summary.label} {formatMonth(month).slice(0, 3)}
          </div>
        </div>
        <MonthGrid
          month={month}
          onMonth={setMonth}
          today={today}
          min={firstDay(habit)}
          max={today}
          day={(date) => {
            const state = dayState(habit, done, date, today);
            return {
              'data-state': state,
              'aria-label': `${formatShort(date)}${state === 'none' ? '' : state === 'done' ? ', done' : ', missed'}`,
              'aria-pressed': state === 'done',
              disabled: !canTick(habit, done, date, today),
              onClick: () => void setHabitDone(habit, date, !done.has(date)),
            };
          }}
        />
        <p className="hint">Filled: done. Outline: missed. Tap a day to correct it.</p>
      </main>
      <footer className="page-actions">
        <button type="button" className="primary" onClick={onEdit}>Edit habit</button>
        <div>
          <button
            type="button"
            className="secondary"
            onClick={() => void (paused ? resumeHabit(habit.id, today) : pauseHabit(habit.id, today))}
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            className="danger"
            onClick={async () => {
              await deleteHabit(habit.id);
              notify('Habit deleted', () => void restoreHabit(habit.id));
              onBack();
            }}
          >
            Delete
          </button>
        </div>
      </footer>
    </>
  );
}
