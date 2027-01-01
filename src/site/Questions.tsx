import { ChevronDown } from 'lucide-react';

export type Question = { q: string; a: string };

export const QUESTIONS: { title: string; items: Question[] }[] = [
  {
    title: 'Getting started',
    items: [
      { q: 'Does Daybook cost anything?', a: 'No. There is nothing to pay for and no card to enter.' },
      { q: 'What do I need to register?', a: 'An email address and a password of at least eight characters.' },
      { q: 'Why are there habits in my new account?', a: 'They are five examples to show the different schedules. Change them, or delete the ones you don’t want.' },
    ],
  },
  {
    title: 'Tasks and habits',
    items: [
      { q: 'What happens to tasks I don’t finish?', a: 'The next day they appear on your Tasks page as left over. Choose Today to keep going, Later to pick another date, or Drop to let it go.' },
      { q: 'I forgot to tick a habit yesterday. Can I fix it?', a: 'Yes. Open yesterday in Calendar and tick it there. Your streak updates straight away.' },
      { q: 'How do I get reminders?', a: 'Turn on Notifications in Settings, then give a task or habit a reminder time. On an iPhone, add Daybook to your Home Screen first. They can arrive a minute or so late, and need an internet connection.' },
      { q: 'How does Daily savings work?', a: 'Tap New task and choose Daily savings. You save ₹1 on 1 January and ₹1 more each day, up to ₹365 on 31 December. Start later in the year and it begins at that day’s amount. Daybook adds a task for each day and can remind you in the evening. It doesn’t hold or move any money.' },
      { q: 'Will a holiday break my streak?', a: 'Not if you pause the habit first. Paused days don’t count against you.' },
      { q: 'Can I get work tasks out of sight?', a: 'Yes. Tap Personal at the top and you’ll only see personal things. Daybook reopens in the space you used last.' },
    ],
  },
  {
    title: 'Your devices and data',
    items: [
      { q: 'How do I put it on my iPhone?', a: 'Open Daybook in Safari, tap Share, then Add to Home Screen. It opens full screen like any other app.' },
      { q: 'What happens when I’m offline?', a: 'Once you’ve logged in, everything keeps working. Changes are saved on your device and sent to your account when you’re back online.' },
      { q: 'Can other users see my tasks?', a: 'No. Your tasks, habits and notes are only shown when you’re logged in to your account.' },
      { q: 'Can I take my data with me?', a: 'Yes. In Settings you can save a file with all your tasks, habits and notes, and load it again later.' },
      { q: 'I forgot my password. What now?', a: 'There is no password reset yet, so keep your password somewhere safe, such as a password manager.' },
    ],
  },
];

export function QuestionList({ items }: { items: Question[] }) {
  return (
    <div>
      {items.map(({ q, a }) => (
        <details key={q}>
          <summary>{q}<ChevronDown size={20} aria-hidden /></summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
