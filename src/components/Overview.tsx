type Count = { done: number; total: number };

function Tile({ name, count }: { name: string; count: Count }) {
  return (
    <>
      <span className="overview-row">
        <strong>{name}</strong>
        <span>{count.total ? `${count.done} of ${count.total} done` : 'None today'}</span>
      </span>
      <span className="progress" aria-hidden>
        <span style={{ width: `${count.total ? (count.done / count.total) * 100 : 0}%` }} />
      </span>
    </>
  );
}

/** Today at a glance, with tasks and habits counted separately. Habits are ticked in their own tab. */
export function Overview({ tasks, habits, onHabits }: { tasks: Count; habits: Count | null; onHabits: () => void }) {
  return (
    <div className="overview">
      <div><Tile name="Tasks" count={tasks} /></div>
      {habits ? (
        <button type="button" onClick={onHabits}><Tile name="Habits" count={habits} /></button>
      ) : null}
    </div>
  );
}
