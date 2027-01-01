import { CalendarDays, CloudOff, Download, Flame, PencilLine, PiggyBank, RefreshCw, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from '../components/Link';
import type { Space } from '../domain/tasks';
import { Clip } from './Clip';
import { DemoDay } from './DemoDay';
import { Cat, Clock, Hills, Mug, Notebook, Plant } from './Drawings';
import { HabitWeek } from './HabitWeek';
import { Moments } from './Moments';
import { Photo } from './Photo';
import { QUESTIONS, QuestionList } from './Questions';
import { SiteLayout, StartLink } from './SiteLayout';
import { ThoughtNotes } from './ThoughtNotes';

const FEATURES = [
  { Icon: CalendarDays, colour: 'teal', title: 'Any date', text: 'Plan today, tomorrow or a day months away.' },
  { Icon: Flame, colour: 'amber', title: 'Streaks', text: 'See how long you’ve kept each habit going.' },
  { Icon: PiggyBank, colour: 'purple', title: 'Daily savings', text: 'Save ₹1 on 1 January, ₹2 the next day, and ₹1 more every day.' },
  { Icon: PencilLine, colour: 'coral', title: 'Daily notes', text: 'Leave a line about the day to read back later.' },
  { Icon: CloudOff, colour: 'purple', title: 'Works offline', text: 'Add and tick things with no connection at all.' },
  { Icon: RefreshCw, colour: 'teal', title: 'Stays in sync', text: 'Your phone and computer show the same lists.' },
  { Icon: Undo2, colour: 'coral', title: 'Undo', text: 'Deleted the wrong thing? Bring it straight back.' },
  { Icon: Download, colour: 'amber', title: 'Your own copy', text: 'Save everything to a file whenever you like.' },
];
const COMMON = [QUESTIONS[0]!.items[0]!, QUESTIONS[1]!.items[0]!, QUESTIONS[2]!.items[1]!, QUESTIONS[2]!.items[2]!];

export function HomePage() {
  const [space, setSpace] = useState<Space>('personal');

  return (
    <SiteLayout title="Daybook: a calm place for your tasks and habits" space={space}>
      <section className="hero">
        <div className="hero-words wrap">
          <h1>Write it down before you forget it</h1>
          <p>Daybook is a calm place for your tasks and habits. Plan the day, tick things off and see how far you’ve come.</p>
          <StartLink className="big" />
          <small>On your phone, tablet and computer</small>
        </div>
        <div className="hero-scene">
          <Hills />
          <Plant className="item plant" />
          <Notebook className="item notebook" />
          <Mug className="item mug" />
          <Clock className="item clock" />
          <div className="hero-clip">
            <Cat awake={false} />
            <Clip name="tour" frame="window" label="Daybook on a computer: adding a task, ticking habits and looking at the calendar" />
          </div>
        </div>
      </section>

      <section className="problem">
        <div className="wrap">
          <div>
            <h2>Your head wasn’t made to hold all this</h2>
            <p>Bills, birthdays, that email from Tuesday, all before breakfast. Put them somewhere safe and stop carrying them around.</p>
            <Photo name="family" alt="Parents in a busy kitchen, one with a laptop and a mug, the other feeding a small child" />
          </div>
          <ThoughtNotes />
        </div>
      </section>

      <section className="part wrap">
        <h2>A day with Daybook</h2>
        <p>A minute in the morning, a few seconds whenever something comes up.</p>
        <Moments />
      </section>

      <section className="try">
        <div className="wrap">
          <div>
            <h2>Go on, try it</h2>
            <p>This is a working page. Add something, tick it off and see who wakes up. Switch to Work and watch the colours change.</p>
            <p>Nothing you type here is saved.</p>
          </div>
          <DemoDay space={space} onSpace={setSpace} />
        </div>
      </section>

      <section className="habits">
        <div className="wrap">
          <div>
            <h2>Habits that fit your real week</h2>
            <p>You don’t wash your hair every day or review your budget every week. Give each habit its own rhythm:</p>
            <ul>
              <li><strong>Every day</strong>, for the small things</li>
              <li><strong>Certain days</strong>, like Wednesday and Sunday</li>
              <li><strong>A few times a week</strong>, on any days you choose</li>
              <li><strong>Once a month</strong>, for the things you forget</li>
            </ul>
            <p>Your streak only counts the days that matter, so a planned day off never breaks it.</p>
          </div>
          <HabitWeek />
        </div>
      </section>

      <section className="part wrap">
        <h2>Work stays at work</h2>
        <p>Two separate spaces, one tap apart. Each has its own colour, so you always know where you are.</p>
        <div className="spaces">
          <div className="space-card blue">
            <Photo name="work" alt="A woman working on a laptop at a tidy desk by a window" />
            <h3>Work</h3>
            <p>Invoices, replies and Monday’s demo. Close it at six and it stays out of sight.</p>
          </div>
          <div className="space-card rose">
            <Photo name="home" alt="A couple relaxing at home on the floor with their dog" />
            <h3>Personal</h3>
            <p>Groceries, the dentist and the habits that are just for you.</p>
          </div>
        </div>
      </section>

      <section className="part wrap">
        <h2>The small things are taken care of</h2>
        <ul className="features">
          {FEATURES.map(({ Icon, colour, title, text }) => (
            <li key={title}>
              <span className="feature-icon" data-colour={colour}><Icon size={22} aria-hidden /></span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </li>
          ))}
        </ul>
        <Link href="/features" className="link-button quiet">See all features</Link>
      </section>

      <section className="questions wrap">
        <div>
          <h2>Questions you might have</h2>
          <Link href="/help" className="link-button quiet">More answers</Link>
        </div>
        <QuestionList items={COMMON} />
      </section>
    </SiteLayout>
  );
}
