import { CalendarPlus, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { addTask } from '../data/tasks';
import { addDays, formatShort, type DateKey } from '../domain/dates';
import type { Space } from '../domain/tasks';
import { DateSheet } from './DateSheet';

type Props = { space: Space; today: DateKey; defaultDate: DateKey; notify: (text: string) => void };

export function AddBox({ space, today, defaultDate, notify }: Props) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [picking, setPicking] = useState(false);
  const tomorrow = addDays(today, 1);
  const otherDate = date !== today && date !== tomorrow;
  const input = useRef<HTMLInputElement>(null);

  // A choice made yesterday should not carry over to a new day.
  useEffect(() => setDate(defaultDate), [today, defaultDate]);

  async function save() {
    const text = title.trim();
    if (!text) return;
    setTitle('');
    input.current?.focus();
    try {
      await addTask({ space, title: text, date });
      if (date !== defaultDate) {
        notify(`Added to ${date === today ? 'Today' : date === tomorrow ? 'Tomorrow' : formatShort(date)}`);
      }
    } catch {
      setTitle((current) => current || text);
      notify('Could not save. Try again.');
    }
  }

  return (
    <>
      <form
        className="add-box"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {/* Keeps the keyboard open when a button in the box is tapped. */}
        <button type="submit" aria-label="Add task" onMouseDown={(e) => e.preventDefault()}>
          <Plus size={17} aria-hidden />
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
          {[today, tomorrow].map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={date === d}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setDate(d)}
            >
              <span>{d === today ? 'Today' : 'Tomorrow'}</span>
            </button>
          ))}
          <button
            type="button"
            aria-pressed={otherDate}
            aria-label={otherDate ? `Change date, ${formatShort(date)}` : 'Pick a date'}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setPicking(true)}
          >
            <span>{otherDate ? formatShort(date).slice(4) : <CalendarPlus size={17} aria-hidden />}</span>
          </button>
        </div>
      </form>
      {picking ? (
        <DateSheet
          title="Add to"
          today={today}
          min={today}
          value={date}
          onPick={(picked) => {
            setDate(picked);
            setPicking(false);
          }}
          onClose={() => setPicking(false)}
        />
      ) : null}
    </>
  );
}
