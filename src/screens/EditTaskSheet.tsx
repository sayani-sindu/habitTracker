import { useState } from 'react';
import { Sheet } from '../components/Sheet';
import { deleteTask, editTask, restoreDeleted } from '../data/tasks';
import type { Task } from '../domain/tasks';

type Props = { task: Task; notify: (text: string, undo?: () => void) => void; onClose: () => void };

export function EditTaskSheet({ task, notify, onClose }: Props) {
  const [title, setTitle] = useState(task.title);
  const [date, setDate] = useState(task.date);
  const [remindAt, setRemindAt] = useState(task.remindAt ?? '');
  const valid = title.trim() !== '' && date !== '';

  return (
    <Sheet title="Edit task" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!valid) return;
          await editTask(task.id, { title, date, remindAt: remindAt || null });
          onClose();
        }}
      >
        <label>
          Task
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} enterKeyHint="done" />
        </label>
        <label>
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Reminder
          <input type="time" value={remindAt} onChange={(e) => setRemindAt(e.target.value)} />
        </label>
        <button type="submit" className="primary" disabled={!valid}>Save</button>
        <button
          type="button"
          className="danger"
          onClick={async () => {
            await deleteTask(task.id);
            notify('Task deleted', () => void restoreDeleted(task.id));
            onClose();
          }}
        >
          Delete task
        </button>
      </form>
    </Sheet>
  );
}
