import { Bell, Repeat, Smile, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Overview } from '../components/Overview';
import { TaskRow, Tick } from '../components/TaskRow';
import { deleteTasks, dropTask, moveTask, restoreDropped, restoreTasks } from '../data/tasks';
import { addDays, formatShort, formatTime, type DateKey } from '../domain/dates';
import type { DoneDays, Habit } from '../domain/habits';
import {
  dailyTasks, leftoverLabel, leftoverTasks, todayTasks, tomorrowTasks, upcomingTasks, type Daily, type Space, type Task,
} from '../domain/tasks';
import { DailySheet } from './DailySheet';

const LEFTOVERS_SHOWN = 3;

export type ScreenProps = {
  tasks: Task[];
  habits: Habit[];
  doneDays: (habitId: string) => DoneDays;
  space: Space;
  today: DateKey;
  notify: (text: string, undo?: () => void) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onHabit: (id: string) => void;
};

type Props = Omit<ScreenProps, 'habits' | 'doneDays' | 'onHabit'> & { onLater: (task: Task) => void };

/** Everything to do, in order: what was left over, today, tomorrow, then each later day. */
export function TasksScreen({ tasks, space, today, notify, onEdit, onDelete, onLater }: Props) {
  const [allLeftovers, setAllLeftovers] = useState(false);
  const [openDaily, setOpenDaily] = useState<Daily | null>(null);
  const leftovers = leftoverTasks(tasks, space, today);
  const planned = todayTasks(tasks, space, today);
  const tomorrow = tomorrowTasks(tasks, space, today);
  const upcoming = upcomingTasks(tasks, space, today);
  const daily = dailyTasks(tasks, space, today);
  const nothing = ![leftovers, planned, tomorrow, upcoming, daily].some((list) => list.length);

  async function removeDaily({ openIds }: Daily) {
    await deleteTasks(openIds);
    notify(openIds.length === 1 ? '1 day deleted' : `${openIds.length} days deleted`, () => void restoreTasks(openIds));
  }

  const group = (title: string, items: Task[], detail?: string) => (
    <section key={title} aria-label={title}>
      <h2>{title}{detail ? <small>{detail}</small> : null}</h2>
      <ul>
        {items.map((task) => <TaskRow key={task.id} task={task} today={today} onEdit={onEdit} onDelete={onDelete} />)}
      </ul>
    </section>
  );

  return (
    <>
      <div className="side">
        <Overview
          counts={[{
            name: 'Today', word: 'done', none: 'No tasks today',
            done: planned.filter((t) => t.doneOn !== null).length, total: planned.length,
          }]}
        />
        {(allLeftovers ? leftovers : leftovers.slice(0, LEFTOVERS_SHOWN)).map((task) => (
          <section key={task.id} className="leftover" aria-label={`Unfinished: ${task.title}`}>
            <p>{leftoverLabel(task.date, today, formatShort)}</p>
            <div className="leftover-title">
              <Tick task={task} today={today} />
              <button type="button" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>
                {task.title}
              </button>
            </div>
            <div className="leftover-actions">
              <button type="button" className="main" onClick={() => void moveTask(task.id, today)}>Today</button>
              <button type="button" onClick={() => onLater(task)}>Later</button>
              <button
                type="button"
                onClick={async () => {
                  await dropTask(task.id, today);
                  notify('Task dropped', () => void restoreDropped(task.id));
                }}
              >
                Drop
              </button>
            </div>
          </section>
        ))}
        {!allLeftovers && leftovers.length > LEFTOVERS_SHOWN ? (
          <button type="button" className="secondary show-more" onClick={() => setAllLeftovers(true)}>
            Show {leftovers.length - LEFTOVERS_SHOWN} more left over
          </button>
        ) : null}
      </div>
      <div className="lists">
        {nothing ? (
          <div className="empty">
            <Smile size={32} aria-hidden />
            <strong>Nothing here yet</strong>
            <p>Use New task to add the first one.</p>
          </div>
        ) : planned.length ? (
          group('Today', planned, formatShort(today))
        ) : (
          <section aria-label="Today">
            <h2>Today<small>{formatShort(today)}</small></h2>
            <p className="hint">Nothing planned for today.</p>
          </section>
        )}
        {tomorrow.length ? group('Tomorrow', tomorrow, formatShort(addDays(today, 1))) : null}
        {[...new Set(upcoming.map((t) => t.date))].map((date) => (
          group(date.slice(0, 4) === today.slice(0, 4) ? formatShort(date) : `${formatShort(date)} ${date.slice(0, 4)}`, upcoming.filter((t) => t.date === date))
        ))}
        {daily.length ? (
          <section aria-label="Every day">
            <h2>Every day</h2>
            <ul>
              {daily.map((item) => (
                <li key={item.series} className="task daily">
                  <Repeat size={17} aria-hidden />
                  <button type="button" className="task-text" aria-label={`Edit all days of ${item.title}`} onClick={() => setOpenDaily(item)}>
                    <span className="task-title">{item.title}</span>
                    {item.remindAt ? <small><Bell size={11} aria-hidden /> {formatTime(item.remindAt)}</small> : null}
                    <small>until {formatShort(item.until)}</small>
                  </button>
                  <button type="button" className="delete" aria-label={`Delete all days of ${item.title}`} onClick={() => void removeDaily(item)}>
                    <Trash2 size={17} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      {openDaily ? (
        <DailySheet daily={openDaily} onDelete={() => void removeDaily(openDaily)} onClose={() => setOpenDaily(null)} />
      ) : null}
    </>
  );
}
