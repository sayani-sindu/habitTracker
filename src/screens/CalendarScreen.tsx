import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HabitIcon } from '../components/HabitIcon';
import { HabitTick } from '../components/HabitTick';
import { NoteField } from '../components/NoteField';
import { TaskRow } from '../components/TaskRow';
import { saveNote } from '../data/notes';
import { setTaskDone } from '../data/tasks';
import { calendarDays, dayLabel, type CalendarDay } from '../domain/calendar';
import { formatMonth, formatShort, shiftMonth, weeksOfMonth, type DateKey } from '../domain/dates';
import { canTick } from '../domain/habits';
import type { Task } from '../domain/tasks';
import type { ScreenProps } from './TasksScreen';

const TASKS_SHOWN = 2;

type Props = ScreenProps & {
  notes: ReadonlyMap<DateKey, string>;
  selected: DateKey;
  onSelect: (date: DateKey) => void;
};

function describe({ date, tasks, habits }: CalendarDay, note: boolean): string {
  const done = habits.filter((h) => h.state === 'done').length;
  return [
    formatShort(date),
    tasks.length ? `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}` : '',
    habits.length ? `${done} of ${habits.length} habits done` : '',
    note ? 'note' : '',
  ].filter(Boolean).join(', ');
}

/** A month of tasks and habits, with the chosen day in full. `habits` includes deleted ones, for their past ticks. */
export function CalendarScreen({
  tasks, habits, doneDays, notes, space, today, selected, onSelect, notify, onEdit, onDelete, onHabit,
}: Props) {
  const [month, setMonth] = useState(shiftMonth(selected, 0));
  useEffect(() => setMonth(shiftMonth(selected, 0)), [selected]);

  const days = calendarDays(tasks, habits, doneDays, weeksOfMonth(month), today);
  // Looking at another month leaves the chosen day open, so it may not be one of the days above.
  const day = days.find((d) => d.date === selected) ?? calendarDays(tasks, habits, doneDays, [selected], today)[0]!;
  const label = dayLabel(selected, today);

  /** Ticking on a past day records that day. A tick or untick can move the task to another day, so it says so. */
  async function toggle(task: Task) {
    const before = task.doneOn;
    const next = before !== null ? null : selected < today ? selected : today;
    await setTaskDone(task.id, next);
    if ((next ?? task.date) === selected) return;
    notify(next === null ? `Not done, back on ${formatShort(task.date)}` : 'Done today', () => void setTaskDone(task.id, before));
  }

  return (
    <>
      <section className="month" aria-label="Month">
        <div className="month-head">
          <h2 aria-live="polite">{formatMonth(month)}</h2>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              onSelect(today);
              setMonth(shiftMonth(today, 0));
            }}
          >
            Today
          </button>
          <button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeft size={20} aria-hidden />
          </button>
          <button type="button" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
        <div className="month-grid">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name) => <span key={name} aria-hidden>{name}</span>)}
          {days.map((d) => (
            <button
              key={d.date}
              type="button"
              aria-label={describe(d, notes.has(d.date))}
              aria-pressed={d.date === selected}
              aria-current={d.date === today ? 'date' : undefined}
              data-outside={d.date.slice(0, 7) !== month.slice(0, 7)}
              onClick={() => onSelect(d.date)}
            >
              <span className="month-day">{Number(d.date.slice(8))}</span>
              <span className="month-tasks">
                {d.tasks.slice(0, TASKS_SHOWN).map((t) => <span key={t.id} data-done={t.doneOn !== null}>{t.title}</span>)}
                {d.tasks.length > TASKS_SHOWN ? <small>{d.tasks.length - TASKS_SHOWN} more</small> : null}
              </span>
              <span className="month-habits">
                {d.habits.map(({ habit, state }) => (
                  <span key={habit.id} data-colour={habit.colour} data-state={state}><HabitIcon name={habit.icon} size={11} /></span>
                ))}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="day" aria-label={label}>
        <h2>{label}</h2>
        <h3>Tasks</h3>
        {day.tasks.length ? (
          <ul>
            {day.tasks.map((task) => (
              <TaskRow key={task.id} task={task} today={today} onToggle={() => void toggle(task)} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </ul>
        ) : (
          <p className="hint">{selected < today ? 'No tasks on this day.' : 'No tasks yet. Use New task to add one.'}</p>
        )}
        {day.habits.length ? (
          <>
            <h3>Habits</h3>
            <ul className="day-habits">
              {day.habits.map(({ habit, state }) => (
                <li key={habit.id} className="habit" data-colour={habit.colour}>
                  <button type="button" className="habit-text" disabled={habit.deletedAt !== null} onClick={() => onHabit(habit.id)}>
                    <HabitIcon name={habit.icon} />
                    <span>{habit.name}</span>
                    {state === 'missed' ? <em>Missed</em> : null}
                  </button>
                  {habit.deletedAt === null && canTick(habit, doneDays(habit.id), selected, today) ? (
                    <HabitTick habit={habit} date={selected} done={state === 'done'} />
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <h3>Note</h3>
        <NoteField
          key={selected}
          label={`Note for ${label}`}
          saved={notes.get(selected) ?? ''}
          onSave={(text) => void saveNote(space, selected, text)}
        />
      </section>
    </>
  );
}
