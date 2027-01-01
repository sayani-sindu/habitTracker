import { Plus } from 'lucide-react';
import type { Space } from '../domain/tasks';
import type { Sync } from '../hooks/useSync';
import { SyncIcon } from './SyncIcon';

type Props = {
  title: string;
  detail: string;
  space: Space;
  sync: Sync['state'];
  onSpace: (space: Space) => void;
  /** The button that adds something: on the right of the header, or floating at the bottom right on a phone. */
  addLabel: string;
  onAdd: () => void;
};

export function Header({ title, detail, space, sync, onSpace, addLabel, onAdd }: Props) {
  return (
    <header className="header">
      <div className="space-switch" role="group" aria-label="Space">
        {(['work', 'personal'] as const).map((s) => (
          <button key={s} type="button" aria-pressed={space === s} onClick={() => onSpace(s)}>
            {s === 'work' ? 'Work' : 'Personal'}
          </button>
        ))}
      </div>
      <div className="title-row">
        <h1>{title}</h1>
        <SyncIcon state={sync} />
      </div>
      <p>{detail}</p>
      <button type="button" className="add" onClick={onAdd}>
        <Plus size={18} aria-hidden /> {addLabel}
      </button>
    </header>
  );
}
