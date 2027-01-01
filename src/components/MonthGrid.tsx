import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { daysInMonth, formatMonth, shiftMonth, weekdayIndex, type DateKey } from '../domain/dates';

type DayProps = ButtonHTMLAttributes<HTMLButtonElement> & { 'data-state'?: string };
type Props = {
  month: DateKey;
  onMonth: (month: DateKey) => void;
  today: DateKey;
  /** Earliest and latest days that can be reached. */
  min: DateKey;
  max?: DateKey;
  day: (date: DateKey) => DayProps;
};

/** A month laid out Monday to Sunday. The caller decides what each day does. */
export function MonthGrid({ month, onMonth, today, min, max, day }: Props) {
  return (
    <div className="calendar">
      <div className="calendar-head">
        <button
          type="button"
          aria-label="Previous month"
          disabled={month <= shiftMonth(min, 0)}
          onClick={() => onMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft size={20} aria-hidden />
        </button>
        <strong aria-live="polite">{formatMonth(month)}</strong>
        <button
          type="button"
          aria-label="Next month"
          disabled={max !== undefined && month >= shiftMonth(max, 0)}
          onClick={() => onMonth(shiftMonth(month, 1))}
        >
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>
      <div className="calendar-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} aria-hidden>{d}</span>
        ))}
        {daysInMonth(month).map((date, i) => (
          <button
            key={date}
            type="button"
            style={i === 0 ? { gridColumnStart: weekdayIndex(date) + 1 } : undefined}
            aria-current={date === today ? 'date' : undefined}
            {...day(date)}
          >
            <span>{i + 1}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
