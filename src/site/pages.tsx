import type { ReactNode } from 'react';
import { Clip } from './Clip';
import { Laptop, Mug, Notebook, Plant } from './Drawings';
import { HabitWeek } from './HabitWeek';
import { HomePage } from './HomePage';
import { Photo } from './Photo';
import { QUESTIONS, QuestionList } from './Questions';
import { PageTop, SiteLayout, StartLink } from './SiteLayout';

function Row({ id, title, colour, picture, children }: { id?: string; title: string; colour: string; picture: ReactNode; children: ReactNode }) {
  return (
    <section className="feature-row wrap" id={id}>
      <div className="feature-words"><h2>{title}</h2>{children}</div>
      <div className="feature-picture" data-colour={colour}>{picture}</div>
    </section>
  );
}

function FeaturesPage() {
  return (
    <SiteLayout title="Features | Daybook">
      <PageTop title="Everything Daybook does">A planner and a habit tracker that stay out of your way.</PageTop>
      <Row id="tasks" title="Add a task in seconds" colour="teal" picture={<Clip name="plan" frame="phone" label="A task is typed and given a date next week" />}>
        <p>Tap New task, type it and choose a day. Add one after another to empty your head in one go.</p>
        <ul>
          <li>Put tasks on today, tomorrow or any later date</li>
          <li>See today, tomorrow and everything after that on one page</li>
          <li>Get a notification at the time you choose</li>
          <li>Repeat a task every day, or save ₹1 more each day until the end of the year</li>
          <li>Rename it, move it to another day or delete it with undo</li>
        </ul>
      </Row>
      <Row id="leftovers" title="Nothing quietly disappears" colour="amber" picture={<Clip name="morning" frame="phone" label="A task left from yesterday is moved to today" />}>
        <p>Didn’t get to it? The next morning Daybook asks what you’d like to do.</p>
        <ul>
          <li><strong>Today</strong> puts it on today’s list</li>
          <li><strong>Later</strong> moves it to another date</li>
          <li><strong>Drop</strong> lets it go, without guilt</li>
        </ul>
      </Row>
      <Row id="habits" title="Habits on your own schedule" colour="coral" picture={<Clip name="habits" frame="phone" label="Two habits are ticked and one is opened to show its calendar" />}>
        <p>Every day, certain weekdays, a few times a week or once a month. Each habit keeps its own streak.</p>
        <ul>
          <li>Pick a colour and an icon for each one</li>
          <li>Correct a past day on the calendar</li>
          <li>Pause a habit while you’re away and keep the streak</li>
          <li>Change the schedule without rewriting the past</li>
        </ul>
      </Row>
      <section className="habits">
        <div className="wrap">
          <div>
            <h2>A streak that’s fair</h2>
            <p>Hair care on Wednesdays and Sundays? Monday doesn’t count against you. Three times a week? Any three days will do.</p>
          </div>
          <HabitWeek />
        </div>
      </section>
      <Row id="calendar" title="Your month at a glance" colour="purple" picture={<Clip name="calendar" frame="phone" label="A note is added to today in the calendar" />}>
        <p>See your tasks and habits on each day, both what’s planned and what you’ve done. Tap a day to open it.</p>
        <ul>
          <li>Tasks done and habits kept this week</li>
          <li>A short note for each day</li>
          <li>Forgot to tick something? Go back to that day and do it</li>
        </ul>
      </Row>
      <Row id="spaces" title="Work and Personal, kept apart" colour="teal" picture={<Clip name="spaces" frame="phone" label="Switching from Personal to Work, which turns blue, and back" />}>
        <p>Two spaces that never mix. Work is blue and Personal is burgundy, so one look tells you where you are.</p>
        <ul>
          <li>Each space has its own tasks, habits and calendar</li>
          <li>Switch with one tap</li>
          <li>Daybook reopens where you left off</li>
        </ul>
      </Row>
      <Row id="sync" title="With you, even offline" colour="amber" picture={<Photo name="desk" alt="A desk with a keyboard, a notebook and a cup of coffee" />}>
        <p>Daybook saves on your device first, so it opens quickly and works on a train, a plane or bad Wi-Fi.</p>
        <ul>
          <li>Changes reach your other devices when you’re online</li>
          <li>Use it in a browser or add it to your Home Screen</li>
          <li>Save a copy of everything to a file, and load it back</li>
        </ul>
      </Row>
    </SiteLayout>
  );
}

function HowPage() {
  return (
    <SiteLayout title="How it works | Daybook">
      <PageTop title="From a full head to a clear list">It takes a couple of minutes to set up, and less than that each day.</PageTop>
      <ol className="steps">
        <li>
          <Row title="Empty your head" colour="coral" picture={<Photo name="writing" alt="Hands writing in a notebook next to coffee and a croissant" />}>
            <p>Create an account, then type everything you’re trying to remember, one line at a time. Don’t sort it yet.</p>
          </Row>
        </li>
        <li>
          <Row title="Give things a day" colour="teal" picture={<Clip name="plan" frame="phone" label="A task is typed and given a date next week" />}>
            <p>Keep today short. Move the rest to tomorrow or to the date it really belongs, and it will be there when the day comes.</p>
          </Row>
        </li>
        <li>
          <Row title="Pick a habit or two" colour="purple" picture={<Clip name="habits" frame="phone" label="Two habits are ticked and one is opened to show its calendar" />}>
            <p>Your account starts with five examples. Keep the ones you like, change their schedule and delete the rest.</p>
          </Row>
        </li>
        <li>
          <Row title="Check in tomorrow" colour="amber" picture={<Photo name="morning" alt="A woman drinking from a mug by a bright window" />}>
            <p>Open Daybook with your morning drink. Decide what to do with anything left over, and start the day knowing what’s in it.</p>
          </Row>
        </li>
      </ol>
    </SiteLayout>
  );
}

const DEVICES = [
  { title: 'iPhone and iPad', Picture: Notebook, steps: ['Open Daybook in Safari', 'Tap the Share button', 'Choose Add to Home Screen', 'Tap Add, then open it and log in'] },
  { title: 'Android', Picture: Plant, steps: ['Open Daybook in Chrome', 'Tap the three dots at the top', 'Choose Add to Home screen', 'Tap Install, then open it and log in'] },
  { title: 'Mac and Windows', Picture: Laptop, steps: ['Open Daybook in Chrome or Edge', 'Click the install icon in the address bar', 'Or in Safari on a Mac, choose File, then Add to Dock', 'Open it like any other app'] },
];

function InstallPage() {
  return (
    <SiteLayout title="Get the app | Daybook">
      <PageTop title="Put Daybook where you’ll see it">There’s nothing to download from a store. Add it from your browser in a few taps.</PageTop>
      <section className="devices wrap">
        {DEVICES.map(({ title, Picture, steps }) => (
          <div key={title}>
            <Picture />
            <h2>{title}</h2>
            <ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
          </div>
        ))}
      </section>
      <Row title="Then it works like an app" colour="coral" picture={<Clip name="morning" frame="phone" label="A task left from yesterday is moved to today" />}>
        <p>It gets its own icon, opens full screen and keeps working without a connection.</p>
        <p>Prefer the browser? That’s fine too. Log in and you’ll see the same lists.</p>
      </Row>
    </SiteLayout>
  );
}

function HelpPage() {
  return (
    <SiteLayout title="Help | Daybook">
      <PageTop title="How can we help?">Short answers to the things people ask first.</PageTop>
      {QUESTIONS.map(({ title, items }) => (
        <section key={title} className="questions wrap">
          <h2>{title}</h2>
          <QuestionList items={items} />
        </section>
      ))}
    </SiteLayout>
  );
}

function AboutPage() {
  return (
    <SiteLayout title="About | Daybook">
      <PageTop title="A diary for what you do">Daybook is a small, independent project with one idea: it should be quicker to write something down than to worry about it.</PageTop>
      <Row title="Why it’s called Daybook" colour="amber" picture={<Photo name="planner" alt="A woman at a table with a mug, writing in her journal" />}>
        <p>A daybook is an old name for a book where you wrote down what happened each day: what was bought, what was sent and what got finished.</p>
        <p>This one works the same way. You plan a little, tick things off, and end up with a record of your days.</p>
      </Row>
      <section className="beliefs">
        <div className="wrap">
          <div><Mug /><h2>Calm first</h2><p>No points, no badges and no red numbers telling you off.</p></div>
          <div><Plant /><h2>Small steps</h2><p>A habit three times a week is still a habit. Missing a day isn’t the end of it.</p></div>
          <div><Notebook /><h2>It’s your book</h2><p>Save a copy of everything whenever you like, and take it with you.</p></div>
        </div>
      </section>
      <div className="wrap about-start"><StartLink className="big" /></div>
    </SiteLayout>
  );
}

function PrivacyPage() {
  return (
    <SiteLayout title="Privacy | Daybook">
      <PageTop title="Your days are your own">What Daybook keeps, where it goes and what it never does, in plain words.</PageTop>
      <article className="words wrap">
        <h2>What is kept</h2>
        <p>Your email address, and the tasks, habits, ticks and notes you add. Your password is handled by the login service and is never stored where Daybook can read it.</p>
        <h2>Where it is kept</h2>
        <p>On each device you log in on, and in a database run by Supabase, so your devices can stay in sync. The website itself is hosted by Vercel, which handles each visit to it, as any web host does.</p>
        <h2>Notifications</h2>
        <p>They are off until you turn them on in Settings. Then Daybook also keeps your time zone and a delivery address for that device. Messages name what is due, are encrypted and travel through the service your device uses, such as Apple’s or Google’s. Turning them off or logging out removes the address.</p>
        <h2>Who can see it</h2>
        <p>Other users can’t. The database only hands over your records to your own login. Whoever runs Daybook has technical access to the database, so don’t use it for passwords or other secrets.</p>
        <h2>What Daybook doesn’t do</h2>
        <p>There are no ads and no tracking or analytics, and your data isn’t sold.</p>
        <h2>Deleting things</h2>
        <p>When you delete something it disappears from your lists. A hidden copy marked as deleted stays in the database, so your other devices know to remove it too. Logging out removes your data from that device. You can’t delete your whole account from the app yet.</p>
      </article>
    </SiteLayout>
  );
}

/** Every page of the website except login and register. New ones also go in vercel.json. */
export const SITE_PAGES: Record<string, () => ReactNode> = {
  '/home': HomePage,
  '/features': FeaturesPage,
  '/how-it-works': HowPage,
  '/install': InstallPage,
  '/help': HelpPage,
  '/about': AboutPage,
  '/privacy': PrivacyPage,
};
