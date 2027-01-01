import { Bell, Check } from 'lucide-react';
import { toggleTask } from '../data/tasks';
import { formatShort, formatTime, type DateKey } from '../domain/dates';
import type { Task } from '../domain/tasks';

type Props = { task: Task; today: DateKey; showDate?: boolean; onEdit: (task: Task) => void };

export function Tick({ task, today }: { task: Task; today: DateKey }) {
  const done = task.doneOn !== null;
  return (
    <button
      type="button"
      className="tick"
      role="checkbox"
      aria-checked={done}
      aria-label={task.title}
      onClick={() => void toggleTask(task, today)}
    >
      <span>{done ? <Check size={16} strokeWidth={3} aria-hidden /> : null}</span>
    </button>
  );
}

export function TaskRow({ task, today, showDate, onEdit }: Props) {
  return (
    <li className="task" data-done={task.doneOn !== null}>
      <Tick task={task} today={today} />
      <button
        type="button"
        className="task-text"
        aria-label={`Edit ${task.title}`}
        onClick={() => onEdit(task)}
      >
        <span className="task-title">{task.title}</span>
        {showDate ? <small>{formatShort(task.date)}</small> : null}
        {task.remindAt ? (
          <small>
            <Bell size={13} aria-hidden /> {formatTime(task.remindAt)}
          </small>
        ) : null}
      </button>
    </li>
  );
}
