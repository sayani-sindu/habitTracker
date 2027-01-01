import { useState } from 'react';
import { formatShort, shiftMonth, type DateKey } from '../domain/dates';
import { MonthGrid } from './MonthGrid';
import { Sheet } from './Sheet';

type Props = {
  title: string;
  today: DateKey;
  min: DateKey;
  value: DateKey;
  onPick: (date: DateKey) => void;
  onClose: () => void;
};

/** A calendar where one tap chooses the day. */
export function DateSheet({ title, today, min, value, onPick, onClose }: Props) {
  const [month, setMonth] = useState(shiftMonth(value, 0));
  return (
    <Sheet title={title} onClose={onClose}>
      <MonthGrid
        month={month}
        onMonth={setMonth}
        today={today}
        min={min}
        day={(day) => ({
          'aria-label': formatShort(day),
          'aria-pressed': day === value,
          disabled: day < min,
          onClick: () => onPick(day),
        })}
      />
    </Sheet>
  );
}
