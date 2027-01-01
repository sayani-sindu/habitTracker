import { CalendarDays, Flame, PencilLine, Sunrise } from 'lucide-react';
import { useRef, useState } from 'react';
import { Clip } from './Clip';
import { Photo } from './Photo';

const MOMENTS = [
  { Icon: Sunrise, title: 'In the morning', text: 'Daybook shows what you didn’t finish yesterday. Do it today, move it to later or drop it.', clip: 'morning', photo: 'morning', alt: 'A woman drinking from a mug by a bright window', label: 'A task left from yesterday is moved to today' },
  { Icon: CalendarDays, title: 'When something comes up', text: 'Tap New task and type it. Put it on today, tomorrow or any date you pick.', clip: 'plan', photo: 'writing', alt: 'Hands writing in a notebook next to coffee and a croissant', label: 'A task is typed and given a date next week' },
  { Icon: Flame, title: 'When you’ve done it', text: 'Tick your habits and watch the streaks grow. Forgot a day? Correct it on the calendar.', clip: 'habits', photo: 'run', alt: 'A man running on a road through a green forest', label: 'Two habits are ticked and one is opened to show its calendar' },
  { Icon: PencilLine, title: 'At the end of the day', text: 'Open the day in your calendar, see what you finished, and leave yourself a short note.', clip: 'calendar', photo: 'planner', alt: 'A woman at a table with a mug, writing in her journal', label: 'A note is added to today in the calendar' },
];

/** Four parts of a day, each with a recording of the app. */
export function Moments() {
  const [chosen, setChosen] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const moment = MOMENTS[chosen]!;
  return (
    <div className="moments">
      <div className="moment-list">
        {MOMENTS.map(({ Icon, title, text }, i) => (
          <button
            key={title}
            type="button"
            aria-pressed={i === chosen}
            onClick={() => {
              setChosen(i);
              // On a phone the recording is below the buttons, so bring it into view.
              stage.current?.scrollIntoView({ block: 'nearest' });
            }}
          >
            <Icon size={22} aria-hidden />
            <span><strong>{title}</strong>{text}</span>
          </button>
        ))}
      </div>
      <div className="moment-stage" ref={stage}>
        <Photo key={moment.photo} name={moment.photo} alt={moment.alt} />
        <Clip key={moment.clip} name={moment.clip} frame="phone" label={moment.label} />
      </div>
    </div>
  );
}
