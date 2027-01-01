import { DueHabits } from '../components/DueHabits';
import { TaskRow } from '../components/TaskRow';
import { addDays } from '../domain/dates';
import { isDueOn } from '../domain/habits';
import { tomorrowTasks, upcomingTasks } from '../domain/tasks';
import type { ScreenProps } from './TodayScreen';

export function TomorrowScreen({ tasks, habits, doneDays, space, today, onEdit, onHabit }: ScreenProps) {
  const planned = tomorrowTasks(tasks, space, today);
  const tomorrow = addDays(today, 1);
  const due = habits.filter((h) => isDueOn(h, doneDays(h.id), tomorrow));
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
      <DueHabits title="Habits coming up" habits={due} doneDays={doneDays} date={tomorrow} onOpen={onHabit} />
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
