import { Bell, Check } from 'lucide-react';
import { setTaskDone } from '../data/tasks';
import { formatShort, formatTime, type DateKey } from '../domain/dates';
import type { Task } from '../domain/tasks';

type TickProps = {
  task: Task;
  today: DateKey;
  /** Replaces the default, which ticks the task today or unticks it. */
  onToggle?: () => void;
};
type Props = TickProps & { showDate?: boolean; hideReminder?: boolean; onEdit: (task: Task) => void };

export function Tick({ task, today, onToggle }: TickProps) {
  const done = task.doneOn !== null;
  return (
    <button
      type="button"
      className="tick"
      role="checkbox"
      aria-checked={done}
      aria-label={task.title}
      onClick={() => (onToggle ? onToggle() : void setTaskDone(task.id, done ? null : today))}
    >
      <span>{done ? <Check size={16} strokeWidth={3} aria-hidden /> : null}</span>
    </button>
  );
}

export function TaskRow({ task, today, onToggle, showDate, hideReminder, onEdit }: Props) {
  return (
    <li className="task" data-done={task.doneOn !== null}>
      <Tick task={task} today={today} onToggle={onToggle} />
      <button
        type="button"
        className="task-text"
        aria-label={`Edit ${task.title}`}
        onClick={() => onEdit(task)}
      >
        <span className="task-title">{task.title}</span>
        {showDate ? <small>{formatShort(task.date)}</small> : null}
        {task.remindAt && !hideReminder ? (
          <small>
            <Bell size={13} aria-hidden /> {formatTime(task.remindAt)}
          </small>
        ) : null}
      </button>
    </li>
  );
}
