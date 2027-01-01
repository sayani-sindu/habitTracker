import { useState } from 'react';
import { ReminderField } from '../components/ReminderField';
import { Sheet } from '../components/Sheet';
import { remindTasks } from '../data/tasks';
import type { Daily } from '../domain/tasks';

/** Sets one reminder time for every remaining day of a daily task. */
export function DailySheet({ daily, onDelete, onClose }: { daily: Daily; onDelete: () => void; onClose: () => void }) {
  const [remindAt, setRemindAt] = useState(daily.remindAt ?? '');
  return (
    <Sheet title={daily.title} onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await remindTasks(daily.openIds, remindAt || null);
          onClose();
        }}
      >
        <ReminderField value={remindAt} onChange={setRemindAt} />
        <button type="submit" className="primary">Save for all days</button>
        <button
          type="button"
          className="danger"
          onClick={() => {
            onDelete();
            onClose();
          }}
        >
          Delete all days
        </button>
      </form>
    </Sheet>
  );
}
