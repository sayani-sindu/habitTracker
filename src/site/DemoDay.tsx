import { Check, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatShort } from '../domain/dates';
import type { Space } from '../domain/tasks';
import { useToday } from '../hooks/useToday';
import { Cat } from './Drawings';

type Item = { title: string; done: boolean };

const START: Record<Space, Item[]> = {
  personal: [
    { title: 'Pay phone bill', done: true },
    { title: 'Buy groceries', done: false },
    { title: 'Book dentist', done: false },
  ],
  work: [
    { title: 'Reply to Priya', done: true },
    { title: 'Send the invoice', done: false },
    { title: 'Prepare Monday’s demo', done: false },
  ],
};

/** A working day page for the home page. Nothing typed here is saved. */
export function DemoDay({ space, onSpace }: { space: Space; onSpace: (space: Space) => void }) {
  const today = useToday();
  const [lists, setLists] = useState(START);
  const [title, setTitle] = useState('');
  const [awake, setAwake] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const items = lists[space];

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [items.length, space]);

  useEffect(() => {
    if (!awake) return;
    const timer = setTimeout(() => setAwake(false), 2200);
    return () => clearTimeout(timer);
  }, [awake, lists]);

  return (
    <div className="demo-seat">
      <Cat awake={awake} />
      <section className="demo" aria-label="Try Daybook">
        <div className="demo-top">
          <div>
            <h2>Today</h2>
            <p>{formatShort(today)}</p>
          </div>
          <div className="demo-spaces" role="group" aria-label="Space">
            {(['work', 'personal'] as const).map((name) => (
              <button key={name} type="button" aria-pressed={space === name} onClick={() => onSpace(name)}>
                {name === 'work' ? 'Work' : 'Personal'}
              </button>
            ))}
          </div>
        </div>
        <ul ref={list}>
          {items.map((item, i) => (
            <li key={`${space}${i}`}>
              <button
                type="button"
                role="checkbox"
                aria-checked={item.done}
                onClick={() => {
                  setLists({ ...lists, [space]: items.map((other, n) => (n === i ? { ...other, done: !other.done } : other)) });
                  setAwake(!item.done);
                }}
              >
                <span className="demo-box">{item.done ? <Check size={14} strokeWidth={3} aria-hidden /> : null}</span>
                <span className="demo-title">{item.title}</span>
              </button>
            </li>
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            setLists({ ...lists, [space]: [...items, { title: title.trim(), done: false }] });
            setTitle('');
          }}
        >
          <input
            aria-label="Try adding a task"
            placeholder="Try it: add a task"
            value={title}
            maxLength={80}
            enterKeyHint="done"
            autoComplete="off"
            onChange={(e) => setTitle(e.target.value)}
          />
          <button type="submit" aria-label="Add"><Plus size={20} aria-hidden /></button>
        </form>
      </section>
    </div>
  );
}
