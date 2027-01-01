import type { Space } from '../domain/tasks';

type Props = {
  title: string;
  detail: string;
  progress?: number;
  space: Space;
  onSpace: (space: Space) => void;
};

export function Header({ title, detail, progress, space, onSpace }: Props) {
  return (
    <header className="header">
      <div className="space-switch" role="group" aria-label="Space">
        {(['work', 'personal'] as const).map((s) => (
          <button key={s} type="button" aria-pressed={space === s} onClick={() => onSpace(s)}>
            {s === 'work' ? 'Work' : 'Personal'}
          </button>
        ))}
      </div>
      <h1>{title}</h1>
      <p>{detail}</p>
      {progress === undefined ? null : (
        <div
          className="progress"
          role="progressbar"
          aria-label="Done today"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        >
          <div style={{ width: `${progress * 100}%` }} />
        </div>
      )}
    </header>
  );
}
