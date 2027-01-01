export type Count = { name: string; done: number; total: number; word: string; none: string };

/** Progress at a glance, shown beside the list on a wide screen. Each tab counts only its own things. */
export function Overview({ counts }: { counts: Count[] }) {
  return (
    <div className="overview">
      {counts.map(({ name, done, total, word, none }) => (
        <div key={name}>
          <span className="overview-row">
            <strong>{name}</strong>
            <span>{total ? `${done} of ${total} ${word}` : none}</span>
          </span>
          <span className="progress" aria-hidden>
            <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
          </span>
        </div>
      ))}
    </div>
  );
}
