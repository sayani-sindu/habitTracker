import { Check } from 'lucide-react';
import { useSeen } from './useSeen';
import { HabitIcon } from '../components/HabitIcon';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
/** One letter a day from Monday: x done, o still to do, - not due. */
const HABITS = [
  { name: 'Night skincare', when: 'Daily', icon: 'moon', colour: 'purple', week: 'xxxxxoo' },
  { name: 'Hair care', when: 'Wed and Sun', icon: 'scissors', colour: 'coral', week: '--x---o' },
  { name: 'My project', when: '3 times a week', icon: 'lightbulb', colour: 'amber', week: 'x-x-x--' },
  { name: 'Morning walk', when: 'Weekdays', icon: 'footprints', colour: 'teal', week: 'xxxxx--' },
];

/** An example week of habits, as a picture for the signed-out pages. */
export function HabitWeek() {
  const { ref, seen } = useSeen<HTMLDivElement>();
  return (
    <div className="week" ref={ref} data-play={seen} role="img" aria-label="Example: four habits with the days they were done this week">
      {HABITS.map(({ name, when, icon, colour, week }) => (
        <div key={name} className="week-habit" data-colour={colour}>
          <HabitIcon name={icon} size={20} />
          <span className="week-name"><strong>{name}</strong>{when}</span>
          <span className="week-days">
            {[...week].map((state, i) => (
              <span key={i} data-state={state} style={{ '--i': i }}>{state === 'x' ? <Check size={12} strokeWidth={3} /> : DAYS[i]}</span>
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}
