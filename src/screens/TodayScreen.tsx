import { Smile } from 'lucide-react';
import { DueHabits } from '../components/DueHabits';
import { TaskRow, Tick } from '../components/TaskRow';
import { dropTask, moveTask, restoreDropped } from '../data/tasks';
import { formatShort, type DateKey } from '../domain/dates';
import { isDueOn, type DoneDays, type Habit } from '../domain/habits';
import { leftoverLabel, leftoverTasks, todayTasks, type Space, type Task } from '../domain/tasks';

export type ScreenProps = {
  tasks: Task[];
  habits: Habit[];
  doneDays: (habitId: string) => DoneDays;
  space: Space;
  today: DateKey;
  notify: (text: string, undo?: () => void) => void;
  onEdit: (task: Task) => void;
  onHabit: (id: string) => void;
};

export function TodayScreen({ tasks, habits, doneDays, space, today, notify, onEdit, onHabit, onLater }: ScreenProps & {
  onLater: (task: Task) => void;
}) {
  const leftovers = leftoverTasks(tasks, space, today);
  const planned = todayTasks(tasks, space, today);
  const due = habits.filter((h) => isDueOn(h, doneDays(h.id), today));

  if (!leftovers.length && !planned.length && !due.length) {
    return (
      <div className="empty">
        <Smile size={44} aria-hidden />
        <strong>Nothing here yet</strong>
        <p>What do you need to do today?</p>
      </div>
    );
  }

  return (
    <>
      {leftovers.map((task) => (
        <section key={task.id} className="leftover" aria-label={`Unfinished: ${task.title}`}>
          <p>{leftoverLabel(task.date, today, formatShort)}</p>
          <div className="leftover-title">
            <Tick task={task} today={today} />
            <button type="button" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>
              {task.title}
            </button>
          </div>
          <div className="leftover-actions">
            <button type="button" className="main" onClick={() => void moveTask(task.id, today)}>Today</button>
            <button type="button" onClick={() => onLater(task)}>Later</button>
            <button
              type="button"
              onClick={async () => {
                await dropTask(task.id, today);
                notify('Task dropped', () => void restoreDropped(task.id));
              }}
            >
              Drop
            </button>
          </div>
        </section>
      ))}
      {planned.length ? (
        <section>
          <h2>Tasks</h2>
          <ul>
            {planned.map((task) => <TaskRow key={task.id} task={task} today={today} onEdit={onEdit} />)}
          </ul>
        </section>
      ) : null}
      <DueHabits title="Habits due" habits={due} doneDays={doneDays} date={today} tickable onOpen={onHabit} />
    </>
  );
}
