import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { HABIT_ICONS, HabitIcon } from '../components/HabitIcon';
import { PageHeader } from '../components/PageHeader';
import { addHabit, editHabit } from '../data/habits';
import { formatTime, parseDateKey, weekdayIndex, type DateKey } from '../domain/dates';
import { currentSchedule, type Habit, type HabitColour, type Schedule } from '../domain/habits';
import type { Space } from '../domain/tasks';

const TYPES: { type: Schedule['type']; label: string }[] = [
  { type: 'daily', label: 'Daily' },
  { type: 'weekdays', label: 'Specific days' },
  { type: 'weekly', label: 'Times a week' },
  { type: 'monthly', label: 'Monthly' },
];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const COLOURS: HabitColour[] = ['teal', 'purple', 'amber', 'coral'];

type Props = { habit?: Habit; space: Space; today: DateKey; onClose: () => void };

export function HabitForm({ habit, space, today, onClose }: Props) {
  const saved = habit ? currentSchedule(habit) : undefined;
  const [name, setName] = useState(habit?.name ?? '');
  const [type, setType] = useState<Schedule['type']>(saved?.type ?? 'daily');
  const [days, setDays] = useState(saved?.type === 'weekdays' ? saved.days : [weekdayIndex(today)]);
  const [times, setTimes] = useState(saved?.type === 'weekly' ? saved.times : 3);
  const [monthDay, setMonthDay] = useState(saved?.type === 'monthly' ? saved.day : parseDateKey(today).getDate());
  const [colour, setColour] = useState<HabitColour>(habit?.colour ?? 'teal');
  const [icon, setIcon] = useState(habit?.icon ?? 'sun');
  const [pickingIcon, setPickingIcon] = useState(false);
  const [reminder, setReminder] = useState(habit?.remindAt != null);
  const [remindAt, setRemindAt] = useState(habit?.remindAt ?? '20:00');

  const valid = name.trim() !== '' && (type !== 'weekdays' || days.length > 0) && (!reminder || remindAt !== '');

  const schedule = (): Schedule => {
    switch (type) {
      case 'daily': return { type };
      case 'weekdays': return { type, days: [...days].sort((a, b) => a - b) };
      case 'weekly': return { type, times };
      case 'monthly': return { type, day: monthDay };
    }
  };

  async function save() {
    if (!valid) return;
    const fields = { name, colour, icon, remindAt: reminder ? remindAt : null, schedule: schedule() };
    await (habit ? editHabit(habit.id, fields, today) : addHabit(space, fields, today));
    onClose();
  }

  return (
    <>
      <PageHeader
        back="Cancel"
        title={habit ? 'Edit habit' : 'New habit'}
        detail={space === 'work' ? 'In Work' : 'In Personal'}
        onBack={onClose}
      />
      <form
        className="habit-form"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="content narrow">
          <label className="field">
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              enterKeyHint="done"
              autoComplete="off"
            />
          </label>

          <fieldset>
            <legend>How often</legend>
            <div className="choices">
              {TYPES.map((t) => (
                <button key={t.type} type="button" aria-pressed={type === t.type} onClick={() => setType(t.type)}>
                  {t.label}
                </button>
              ))}
            </div>
          </fieldset>

          {type === 'weekdays' ? (
            <fieldset>
              <legend>Which days</legend>
              <div className="weekdays">
                {DAYS.map((day, i) => (
                  <button
                    key={day}
                    type="button"
                    aria-label={day}
                    aria-pressed={days.includes(i)}
                    onClick={() => setDays(days.includes(i) ? days.filter((d) => d !== i) : [...days, i])}
                  >
                    {day[0]}
                  </button>
                ))}
              </div>
              {days.length ? null : <p className="hint">Choose at least one day.</p>}
            </fieldset>
          ) : null}

          {type === 'weekly' ? (
            <fieldset>
              <legend>Times a week</legend>
              <div className="stepper">
                <button type="button" aria-label="Fewer" disabled={times <= 1} onClick={() => setTimes(times - 1)}>
                  <Minus size={18} aria-hidden />
                </button>
                <strong aria-live="polite">{times === 1 ? '1 time' : `${times} times`}</strong>
                <button type="button" aria-label="More" disabled={times >= 7} onClick={() => setTimes(times + 1)}>
                  <Plus size={18} aria-hidden />
                </button>
              </div>
              <p className="hint">Shows until you reach {times} that week.</p>
            </fieldset>
          ) : null}

          {type === 'monthly' ? (
            <label className="field">
              Day of the month
              <select value={monthDay} onChange={(e) => setMonthDay(Number(e.target.value))}>
                {Array.from({ length: 31 }, (_, i) => (
                  <option key={i} value={i + 1}>Day {i + 1}</option>
                ))}
              </select>
              {monthDay > 28 ? <p className="hint">Uses the last day in shorter months.</p> : null}
            </label>
          ) : null}

          <fieldset>
            <legend>Colour and icon</legend>
            <div className="look">
              {COLOURS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="swatch"
                  data-colour={c}
                  aria-label={c}
                  aria-pressed={colour === c}
                  onClick={() => setColour(c)}
                >
                  <span />
                </button>
              ))}
              <button
                type="button"
                className="change-icon"
                aria-expanded={pickingIcon}
                onClick={() => setPickingIcon(!pickingIcon)}
              >
                <HabitIcon name={icon} /> Change
              </button>
            </div>
            {pickingIcon ? (
              <div className="icons">
                {Object.entries(HABIT_ICONS).map(([key, { label }]) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={label}
                    aria-pressed={icon === key}
                    onClick={() => {
                      setIcon(key);
                      setPickingIcon(false);
                    }}
                  >
                    <HabitIcon name={key} />
                  </button>
                ))}
              </div>
            ) : null}
          </fieldset>

          <div className="reminder">
            <span>
              Reminder
              {reminder && remindAt ? <small>{formatTime(remindAt)} on days it is due</small> : null}
            </span>
            <button
              type="button"
              className="switch"
              role="switch"
              aria-checked={reminder}
              aria-label="Reminder"
              onClick={() => setReminder(!reminder)}
            >
              <span />
            </button>
          </div>
          {reminder ? (
            <label className="field">
              Reminder time
              <input type="time" value={remindAt} onChange={(e) => setRemindAt(e.target.value)} />
            </label>
          ) : null}
        </div>
        <footer className="page-actions">
          <button type="submit" className="primary" disabled={!valid}>Save habit</button>
        </footer>
      </form>
    </>
  );
}
