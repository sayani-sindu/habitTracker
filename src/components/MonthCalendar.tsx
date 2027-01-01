import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { daysInMonth, formatMonth, formatShort, shiftMonth, weekdayIndex, type DateKey } from '../domain/dates';

type Props = { value: DateKey; min: DateKey; today: DateKey; onChange: (date: DateKey) => void };

export function MonthCalendar({ value, min, today, onChange }: Props) {
  const [month, setMonth] = useState(shiftMonth(value, 0));
  const days = daysInMonth(month);

  return (
    <div className="calendar">
      <div className="calendar-head">
        <button
          type="button"
          aria-label="Previous month"
          disabled={month <= shiftMonth(min, 0)}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft size={20} aria-hidden />
        </button>
        <strong aria-live="polite">{formatMonth(month)}</strong>
        <button type="button" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}>
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>
      <div className="calendar-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} aria-hidden>{d}</span>
        ))}
        {days.map((day, i) => (
          <button
            key={day}
            type="button"
            style={i === 0 ? { gridColumnStart: weekdayIndex(day) + 1 } : undefined}
            aria-label={formatShort(day)}
            aria-pressed={day === value}
            aria-current={day === today ? 'date' : undefined}
            disabled={day < min}
            onClick={() => onChange(day)}
          >
            <span>{i + 1}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
