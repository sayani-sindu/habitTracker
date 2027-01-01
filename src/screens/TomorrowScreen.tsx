import { TaskRow } from '../components/TaskRow';
import { tomorrowTasks, upcomingTasks } from '../domain/tasks';
import type { ScreenProps } from './TodayScreen';

export function TomorrowScreen({ tasks, space, today, onEdit }: ScreenProps) {
  const planned = tomorrowTasks(tasks, space, today);
  const upcoming = upcomingTasks(tasks, space, today);

  return (
    <>
      <section>
        <h2>Tasks</h2>
        {planned.length ? (
          <ul>
            {planned.map((task) => <TaskRow key={task.id} task={task} today={today} onEdit={onEdit} />)}
          </ul>
        ) : (
          <p className="hint">Nothing planned yet.</p>
        )}
      </section>
      {upcoming.length ? (
        <section>
          <h2>Upcoming</h2>
          <ul>
            {upcoming.map((task) => (
              <TaskRow key={task.id} task={task} today={today} showDate onEdit={onEdit} />
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
