import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { addTask } from '../data/tasks';
import { addDays, type DateKey } from '../domain/dates';
import type { Space } from '../domain/tasks';

type Day = 'today' | 'tomorrow';
type Props = { space: Space; today: DateKey; defaultDay: Day; notify: (text: string) => void };

export function AddBox({ space, today, defaultDay, notify }: Props) {
  const [title, setTitle] = useState('');
  const [day, setDay] = useState<Day>(defaultDay);
  const input = useRef<HTMLInputElement>(null);

  // A choice made yesterday should not carry over to a new day.
  useEffect(() => setDay(defaultDay), [today, defaultDay]);

  async function save() {
    const text = title.trim();
    if (!text) return;
    setTitle('');
    input.current?.focus();
    try {
      await addTask({ space, title: text, date: day === 'today' ? today : addDays(today, 1) });
      if (day !== defaultDay) notify(day === 'today' ? 'Added to Today' : 'Added to Tomorrow');
    } catch {
      setTitle((current) => current || text);
      notify('Could not save. Try again.');
    }
  }

  return (
    <form
      className="add-box"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {/* Keeps the keyboard open when a button in the box is tapped. */}
      <button type="submit" aria-label="Add task" onMouseDown={(e) => e.preventDefault()}>
        <Plus size={20} aria-hidden />
      </button>
      <input
        ref={input}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Add a task"
        aria-label="New task"
        enterKeyHint="done"
        autoComplete="off"
        maxLength={200}
      />
      <div className="day-toggle" role="group" aria-label="Add to">
        {(['today', 'tomorrow'] as const).map((d) => (
          <button
            key={d}
            type="button"
            aria-pressed={day === d}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setDay(d)}
          >
            <span>{d === 'today' ? 'Today' : 'Tomorrow'}</span>
          </button>
        ))}
      </div>
    </form>
  );
}
