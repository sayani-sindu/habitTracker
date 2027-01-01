import { Settings } from 'lucide-react';
import type { Space } from '../domain/tasks';
import type { Sync } from '../hooks/useSync';
import { SyncIcon } from './SyncIcon';

type Props = {
  title: string;
  detail: string;
  space: Space;
  sync: Sync['state'];
  onSpace: (space: Space) => void;
  onSettings: () => void;
};

export function Header({ title, detail, space, sync, onSpace, onSettings }: Props) {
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
        <button type="button" aria-label="Settings" onClick={onSettings}>
          <Settings size={18} aria-hidden />
        </button>
      </div>
      <p>{detail}</p>
    </header>
  );
}
