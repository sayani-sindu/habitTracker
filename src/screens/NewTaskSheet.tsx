import { useEffect, useRef, useState } from 'react';
import { MonthGrid } from '../components/MonthGrid';
import { ReminderField } from '../components/ReminderField';
import { Sheet } from '../components/Sheet';
import { addTasks } from '../data/tasks';
import { addDays, dayOfYear, endOfYear, formatShort, shiftMonth, type DateKey } from '../domain/dates';
import { planTasks, savingsTotal, type Repeat, type Space } from '../domain/tasks';

const REPEATS: { repeat: Repeat; label: string }[] = [
  { repeat: 'once', label: 'Once' },
  { repeat: 'daily', label: 'Every day' },
  { repeat: 'savings', label: 'Daily savings' },
];
const SAVINGS_NAME = 'Save';
const SAVINGS_TIME = '20:00';

type Props = {
  space: Space;
  today: DateKey;
  /** The day chosen at first. */
  defaultDate: DateKey;
  notify: (text: string) => void;
  onAdded: (date: DateKey) => void;
  onClose: () => void;
};

export function NewTaskSheet({ space, today, defaultDate, notify, onAdded, onClose }: Props) {
  const tomorrow = addDays(today, 1);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(defaultDate);
  const [picking, setPicking] = useState(false);
  const [month, setMonth] = useState(shiftMonth(defaultDate, 0));
  const [repeat, setRepeat] = useState<Repeat>('once');
  const [chosenEnd, setChosenEnd] = useState('');
  const [remindAt, setRemindAt] = useState('');
  const [status, setStatus] = useState('');
  const saving = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const other = date !== today && date !== tomorrow;

  // Savings follow the day of the year, so they stop at its end. Other daily tasks last up to a year.
  const latest = repeat === 'savings' ? endOfYear(date) : addDays(date, 365);
  const until = chosenEnd >= date && chosenEnd <= latest ? chosenEnd : endOfYear(date);
  const dayName = date === today ? 'Today' : date === tomorrow ? 'Tomorrow' : formatShort(date);

  // Runs after the panel has opened, so the keyboard comes up ready to type.
  useEffect(() => input.current?.focus(), []);

  async function save(another: boolean) {
    const text = title.trim();
    if (!text || saving.current) return;
    saving.current = true;
    try {
      const planned = planTasks(text, date, until, repeat);
      await addTasks(space, planned, remindAt || null);
      const message = planned.length > 1 ? `Added for ${planned.length} days` : `Added to ${dayName}`;
      onAdded(date);
      if (another) {
        setTitle('');
        setRepeat('once');
        setRemindAt('');
        setStatus(`${message}: ${text}`);
        input.current?.focus();
      } else {
        notify(message);
        onClose();
      }
    } catch {
      setStatus('Could not save. Try again.');
    } finally {
      saving.current = false;
    }
  }

  return (
    <Sheet title="New task" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save(false);
        }}
      >
        <label>
          Task
          <input
            ref={input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What do you need to do?"
            enterKeyHint="done"
            autoComplete="off"
            maxLength={200}
          />
        </label>

        <fieldset>
          <legend>{repeat === 'once' ? 'Day' : 'First day'}</legend>
          <div className="choices three">
            <button type="button" aria-pressed={date === today} onClick={() => { setDate(today); setPicking(false); }}>Today</button>
            <button type="button" aria-pressed={date === tomorrow} onClick={() => { setDate(tomorrow); setPicking(false); }}>Tomorrow</button>
            <button type="button" aria-pressed={other} aria-expanded={picking} onClick={() => setPicking(!picking)}>
              {other ? formatShort(date) : 'Pick a date'}
            </button>
          </div>
          {picking ? (
            <MonthGrid
              month={month}
              onMonth={setMonth}
              today={today}
              min={today}
              day={(day) => ({
                'aria-label': formatShort(day),
                'aria-pressed': day === date,
                disabled: day < today,
                onClick: () => {
                  setDate(day);
                  setPicking(false);
                },
              })}
            />
          ) : null}
        </fieldset>

        <fieldset>
          <legend>Repeat</legend>
          <div className="choices three">
            {REPEATS.map((r) => (
              <button
                key={r.repeat}
                type="button"
                aria-pressed={repeat === r.repeat}
                onClick={() => {
                  setRepeat(r.repeat);
                  if (r.repeat === 'savings') {
                    if (!title.trim()) setTitle(SAVINGS_NAME);
                    if (!remindAt) setRemindAt(SAVINGS_TIME);
                  }
                  if (r.repeat !== 'savings' && title === SAVINGS_NAME) setTitle('');
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
        </fieldset>
        {repeat !== 'once' ? (
          <>
            <label>
              Last day
              <input type="date" value={until} min={date} max={latest} onChange={(e) => setChosenEnd(e.target.value)} />
            </label>
            {repeat === 'savings' ? (
              <p className="sheet-note">
                ₹{dayOfYear(date)} on {formatShort(date)}, then ₹1 more each day, up to ₹{dayOfYear(until)} on {formatShort(until)}.
                That adds up to <strong>₹{savingsTotal(date, until).toLocaleString('en-IN')}</strong>.
              </p>
            ) : null}
          </>
        ) : null}

        <ReminderField value={remindAt} onChange={setRemindAt} />

        <button type="submit" className="primary" disabled={!title.trim()}>Add task</button>
        <button type="button" className="secondary cancel" disabled={!title.trim()} onClick={() => void save(true)}>
          Add and write another
        </button>
        <p className="sheet-status" role="status">{status}</p>
      </form>
    </Sheet>
  );
}
