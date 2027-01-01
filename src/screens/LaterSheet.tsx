import { useState } from 'react';
import { MonthCalendar } from '../components/MonthCalendar';
import { Sheet } from '../components/Sheet';
import { moveTask } from '../data/tasks';
import { addDays, formatShort, nextMonday, type DateKey } from '../domain/dates';
import type { Task } from '../domain/tasks';

type Props = {
  task: Task;
  today: DateKey;
  notify: (text: string, undo?: () => void) => void;
  onClose: () => void;
};

export function LaterSheet({ task, today, notify, onClose }: Props) {
  const tomorrow = addDays(today, 1);
  const [date, setDate] = useState(tomorrow);

  async function move(to: DateKey) {
    await moveTask(task.id, to);
    notify(`Moved to ${formatShort(to)}`, () => void moveTask(task.id, task.date));
    onClose();
  }

  return (
    <Sheet title="Move to" onClose={onClose}>
      <div className="quick-dates">
        <button type="button" onClick={() => void move(tomorrow)}>Tomorrow</button>
        <button type="button" onClick={() => void move(nextMonday(today))}>Next Monday</button>
      </div>
      <MonthCalendar value={date} min={tomorrow} today={today} onChange={setDate} />
      <button type="button" className="primary" onClick={() => void move(date)}>
        Move to {formatShort(date)}
      </button>
    </Sheet>
  );
}
