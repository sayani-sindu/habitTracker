import { useSeen } from './useSeen';

const THOUGHTS = [
  { text: 'Rent is due on the 5th', colour: 'amber' },
  { text: 'Did I water the plants?', colour: 'teal' },
  { text: 'Renew passport!!', colour: 'coral' },
  { text: 'Start running again', colour: 'purple' },
  { text: 'Reply to that email', colour: 'amber' },
  { text: 'Mum’s birthday gift', colour: 'coral' },
];

/** Loose notes that settle into rows once they are scrolled into view. */
export function ThoughtNotes() {
  const { ref, seen } = useSeen<HTMLUListElement>();
  return (
    <ul className="thoughts" ref={ref} data-tidy={seen} aria-label="Things people try to remember">
      {THOUGHTS.map(({ text, colour }) => <li key={text} data-colour={colour}>{text}</li>)}
    </ul>
  );
}
