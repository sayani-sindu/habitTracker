import { useLiveQuery } from 'dexie-react-hooks';
import { CloudOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { TabBar, type Tab } from './components/TabBar';
import { Toast, type ToastMessage } from './components/Toast';
import type { User } from './data/auth';
import { deleteHabit, listDoneDays, listHabits, restoreHabit } from './data/habits';
import { listNotes } from './data/notes';
import { refreshPush } from './data/push';
import { deleteTasks, listTasks, restoreTasks } from './data/tasks';
import { weekSummary } from './domain/calendar';
import { formatShort, type DateKey } from './domain/dates';
import { isPausedOn, type DoneDays, type Habit } from './domain/habits';
import type { Task } from './domain/tasks';
import { useSpace } from './hooks/useSpace';
import { useSync } from './hooks/useSync';
import { useToday } from './hooks/useToday';
import { CalendarScreen } from './screens/CalendarScreen';
import { EditTaskSheet } from './screens/EditTaskSheet';
import { HabitDetail } from './screens/HabitDetail';
import { HabitForm } from './screens/HabitForm';
import { HabitsScreen } from './screens/HabitsScreen';
import { LaterSheet } from './screens/LaterSheet';
import { NewTaskSheet } from './screens/NewTaskSheet';
import { SettingsScreen } from './screens/SettingsScreen';
import { TasksScreen } from './screens/TasksScreen';

type OpenSheet = { kind: 'edit' | 'later'; task: Task } | { kind: 'new' } | null;
/** A full page shown over the tabs. */
type Page = { kind: 'habit' | 'edit-habit'; id: string } | { kind: 'new-habit' } | null;

const TITLES: Record<Tab, string> = { tasks: 'Tasks', habits: 'Habits', calendar: 'Calendar', settings: 'Settings' };
const NO_DAYS: DoneDays = new Set();

type Props = { user: User; onLoggedOut: () => void };

export function App({ user, onLoggedOut }: Props) {
  const sync = useSync(user.id, onLoggedOut);
  const today = useToday();
  const [space, setSpace] = useSpace();
  const [tab, setTab] = useState<Tab>('tasks');
  const [page, setPage] = useState<Page>(null);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  /** The day open in the calendar. Null follows today. */
  const [chosenDay, setChosenDay] = useState<DateKey | null>(null);
  const day = chosenDay ?? today;
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loaded = useLiveQuery(async () => {
    const [tasks, habits, days, notes] = await Promise.all([
      listTasks(space), listHabits(space), listDoneDays(space), listNotes(space),
    ]);
    return { space, tasks, habits, days, notes };
  }, [space]);
  // Right after a switch this still holds the other space, so wait for the new one.
  const data = sync.ready && loaded?.space === space ? loaded : undefined;

  useEffect(() => void refreshPush().catch(() => undefined), []);

  const notify = (text: string, undo?: () => void) => setToast({ id: Date.now(), text, undo });
  const tasks = data?.tasks ?? [];
  const allHabits = data?.habits ?? [];
  const habits = allHabits.filter((h) => h.deletedAt === null);
  const doneDays = (id: string) => data?.days.get(id) ?? NO_DAYS;

  async function removeTask(task: Task) {
    await deleteTasks([task.id]);
    notify('Task deleted', () => void restoreTasks([task.id]));
  }
  async function removeHabit(gone: Habit) {
    await deleteHabit(gone.id);
    notify('Habit deleted', () => void restoreHabit(gone.id));
  }

  const habit = page && 'id' in page ? habits.find((h) => h.id === page.id) : undefined;
  const openPage =
    page?.kind === 'new-habit' ? (
      <HabitForm space={space} today={today} onClose={() => setPage(null)} />
    ) : page?.kind === 'edit-habit' && habit ? (
      <HabitForm
        habit={habit}
        space={space}
        today={today}
        onClose={() => setPage({ kind: 'habit', id: habit.id })}
      />
    ) : habit ? (
      <HabitDetail
        habit={habit}
        done={doneDays(habit.id)}
        today={today}
        back={TITLES[tab]}
        onDelete={() => {
          void removeHabit(habit);
          setPage(null);
        }}
        onBack={() => setPage(null)}
        onEdit={() => setPage({ kind: 'edit-habit', id: habit.id })}
      />
    ) : null;

  const week = weekSummary(tasks, allHabits, doneDays, today);
  const detail = {
    tasks: formatShort(today),
    habits: `${habits.filter((h) => !isPausedOn(h, today)).length} active`,
    calendar: `This week: ${week.tasksDone} ${week.tasksDone === 1 ? 'task' : 'tasks'} done, ${week.kept} of ${week.due} habits kept`,
    settings: '',
  }[tab];

  const screenProps = {
    tasks,
    habits,
    doneDays,
    space,
    today,
    notify,
    onEdit: (task: Task) => setSheet({ kind: 'edit', task }),
    onDelete: (task: Task) => void removeTask(task),
    onHabit: (id: string) => setPage({ kind: 'habit', id }),
  };

  return (
    <div className="app" data-page={openPage !== null}>
      <TabBar
        tab={tab}
        onTab={(next) => {
          setTab(next);
          setChosenDay(null);
          setPage(null);
        }}
      />
      <div className="pane">
        {openPage ?? (tab === 'settings' ? (
          <SettingsScreen user={user} sync={sync} today={today} notify={notify} onLoggedOut={onLoggedOut} />
        ) : (
          <>
            <Header
              title={TITLES[tab]}
              detail={detail}
              space={space}
              sync={sync.state}
              onSpace={setSpace}
              addLabel={tab === 'habits' ? 'New habit' : 'New task'}
              onAdd={() => (tab === 'habits' ? setPage({ kind: 'new-habit' }) : setSheet({ kind: 'new' }))}
            />
            {sync.state === 'offline' ? (
              <p className="offline" role="status"><CloudOff size={16} aria-hidden /> Offline. Changes will sync later.</p>
            ) : null}
            <main className="content" data-tab={tab} key={`${space}-${tab}`}>
              {data === undefined ? (
                sync.ready ? null : <p className="hint">Getting your data…</p>
              ) : tab === 'tasks' ? (
                <TasksScreen {...screenProps} onLater={(task) => setSheet({ kind: 'later', task })} />
              ) : tab === 'habits' ? (
                <HabitsScreen
                  habits={habits}
                  doneDays={doneDays}
                  today={today}
                  week={week}
                  onOpen={screenProps.onHabit}
                  onDelete={(gone) => void removeHabit(gone)}
                />
              ) : (
                <CalendarScreen {...screenProps} habits={allHabits} notes={data.notes} selected={day} onSelect={setChosenDay} />
              )}
            </main>
          </>
        ))}
        <Toast message={toast} onClose={() => setToast(null)} />
      </div>
      {sheet?.kind === 'new' ? (
        <NewTaskSheet
          space={space}
          today={today}
          defaultDate={tab === 'calendar' && day > today ? day : today}
          notify={notify}
          onAdded={(date) => {
            if (tab === 'calendar') setChosenDay(date);
          }}
          onClose={() => setSheet(null)}
        />
      ) : null}
      {sheet?.kind === 'edit' ? (
        <EditTaskSheet task={sheet.task} onDelete={(task) => void removeTask(task)} onClose={() => setSheet(null)} />
      ) : null}
      {sheet?.kind === 'later' ? (
        <LaterSheet task={sheet.task} today={today} notify={notify} onClose={() => setSheet(null)} />
      ) : null}
    </div>
  );
}
