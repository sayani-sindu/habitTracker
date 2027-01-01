import { useState } from 'react';
import { HabitIcon } from '../components/HabitIcon';
import { NoteField } from '../components/NoteField';
import { TaskRow } from '../components/TaskRow';
import { saveNote } from '../data/notes';
import { setTaskDone } from '../data/tasks';
import type { DateKey } from '../domain/dates';
import { historyDays, historyLabel, weekSummary } from '../domain/history';
import type { ScreenProps } from './TodayScreen';

const PAGE = 30;

type Props = ScreenProps & { notes: ReadonlyMap<DateKey, string> };

/** `habits` includes deleted ones, so their past ticks still show. */
export function HistoryScreen({ tasks, habits, doneDays, notes, space, today, notify, onEdit, onHabit }: Props) {
  const [shown, setShown] = useState(PAGE);
  const week = weekSummary(tasks, habits, doneDays, today);
  const days = historyDays(tasks, habits, doneDays, notes, today);

  return (
    <>
      <div className="stats">
        <div data-colour="purple">
          <strong>{week.tasksDone}</strong>
          {week.tasksDone === 1 ? 'task done' : 'tasks done'}
        </div>
        <div data-colour="teal">
          <strong>{week.kept} of {week.due}</strong>
          habits kept
        </div>
      </div>
      {days.slice(0, shown).map((day) => (
        <section key={day.date} className="history-day" aria-label={historyLabel(day.date, today)}>
          <h2>{historyLabel(day.date, today)}</h2>
          <NoteField
            label={`Note for ${historyLabel(day.date, today)}`}
            saved={day.note}
            onSave={(text) => void saveNote(space, day.date, text)}
          />
          {day.tasks.length ? (
            <div>
              <h3>Tasks</h3>
              <ul>
                {day.tasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    today={today}
                    hideReminder
                    onEdit={onEdit}
                    onToggle={async () => {
                      await setTaskDone(task.id, null);
                      notify('Marked as not done', () => void setTaskDone(task.id, day.date));
                    }}
                  />
                ))}
              </ul>
            </div>
          ) : null}
          {day.habits.length ? (
            <div>
              <h3>Habits</h3>
              <ul className="chips">
                {day.habits.map((habit) => (
                  <li key={habit.id} data-colour={habit.colour}>
                    <button
                      type="button"
                      disabled={habit.deletedAt !== null}
                      onClick={() => onHabit(habit.id)}
                    >
                      <HabitIcon name={habit.icon} size={14} />
                      <span>{habit.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ))}
      {days.length === 1 && !days[0]!.tasks.length && !days[0]!.habits.length ? (
        <p className="hint">Tasks and habits you tick are saved here.</p>
      ) : null}
      {days.length > shown ? (
        <button type="button" className="secondary show-more" onClick={() => setShown(shown + PAGE)}>
          Show earlier days
        </button>
      ) : null}
    </>
  );
}
