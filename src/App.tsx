import { useLiveQuery } from 'dexie-react-hooks';
import { CloudOff } from 'lucide-react';
import { useState } from 'react';
import { AddBox } from './components/AddBox';
import { Header } from './components/Header';
import { TabBar, type Tab } from './components/TabBar';
import { Toast, type ToastMessage } from './components/Toast';
import type { User } from './data/auth';
import { listDoneDays, listHabits } from './data/habits';
import { listNotes } from './data/notes';
import { listTasks } from './data/tasks';
import { addDays, formatShort, startOfWeek } from './domain/dates';
import { isPausedOn, type DoneDays } from './domain/habits';
import { tomorrowTasks, type Task } from './domain/tasks';
import { useSpace } from './hooks/useSpace';
import { useSync } from './hooks/useSync';
import { useToday } from './hooks/useToday';
import { EditTaskSheet } from './screens/EditTaskSheet';
import { HabitDetail } from './screens/HabitDetail';
import { HabitForm } from './screens/HabitForm';
import { HabitsScreen } from './screens/HabitsScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { LaterSheet } from './screens/LaterSheet';
import { SettingsScreen } from './screens/SettingsScreen';
import { TodayScreen } from './screens/TodayScreen';
import { TomorrowScreen } from './screens/TomorrowScreen';

type OpenSheet = { kind: 'edit' | 'later'; task: Task } | null;
/** A full page shown over the tabs. */
type Page = { kind: 'habit' | 'edit-habit'; id: string } | { kind: 'new-habit' } | { kind: 'settings' } | null;

const TITLES: Record<Tab, string> = { today: 'Today', tomorrow: 'Tomorrow', habits: 'Habits', history: 'History' };
const NO_DAYS: DoneDays = new Set();

type Props = { user: User; onLoggedOut: () => void };

export function App({ user, onLoggedOut }: Props) {
  const sync = useSync(user.id, onLoggedOut);
  const today = useToday();
  const [space, setSpace] = useSpace();
  const [tab, setTab] = useState<Tab>('today');
  const [page, setPage] = useState<Page>(null);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loaded = useLiveQuery(async () => {
    const [tasks, habits, days, notes] = await Promise.all([
      listTasks(space), listHabits(space), listDoneDays(space), listNotes(space),
    ]);
    return { space, tasks, habits, days, notes };
  }, [space]);
  // Right after a switch this still holds the other space, so wait for the new one.
  const data = sync.ready && loaded?.space === space ? loaded : undefined;

  const notify = (text: string, undo?: () => void) => setToast({ id: Date.now(), text, undo });
  const tasks = data?.tasks ?? [];
  const allHabits = data?.habits ?? [];
  const habits = allHabits.filter((h) => h.deletedAt === null);
  const doneDays = (id: string) => data?.days.get(id) ?? NO_DAYS;

  const habit = page && 'id' in page ? habits.find((h) => h.id === page.id) : undefined;
  const openPage =
    page?.kind === 'new-habit' ? (
      <HabitForm space={space} today={today} onClose={() => setPage(null)} />
    ) : page?.kind === 'settings' ? (
      <SettingsScreen
        user={user}
        sync={sync}
        today={today}
        notify={notify}
        onBack={() => setPage(null)}
        onLoggedOut={onLoggedOut}
      />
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
        notify={notify}
        onBack={() => setPage(null)}
        onEdit={() => setPage({ kind: 'edit-habit', id: habit.id })}
      />
    ) : null;

  const tomorrow = addDays(today, 1);

  const header = {
    today: { detail: formatShort(today) },
    tomorrow: { detail: `${formatShort(tomorrow)}, ${tomorrowTasks(tasks, space, today).length} planned` },
    habits: { detail: `${habits.filter((h) => !isPausedOn(h, today)).length} active` },
    history: { detail: `Week of ${formatShort(startOfWeek(today)).slice(4)}` },
  }[tab];

  const screenProps = {
    tasks,
    habits,
    doneDays,
    space,
    today,
    notify,
    onEdit: (task: Task) => setSheet({ kind: 'edit', task }),
    onHabit: (id: string) => setPage({ kind: 'habit', id }),
  };

  return (
    <div className="app" data-page={openPage !== null}>
      <TabBar
        tab={tab}
        onTab={(next) => {
          setTab(next);
          setPage(null);
        }}
      />
      <div className="pane">
        {openPage ?? (
          <>
            <Header
              title={TITLES[tab]}
              {...header}
              space={space}
              sync={sync.state}
              onSpace={setSpace}
              onSettings={() => setPage({ kind: 'settings' })}
            />
            {sync.state === 'offline' ? (
              <p className="offline" role="status"><CloudOff size={16} aria-hidden /> Offline. Changes will sync later.</p>
            ) : null}
            <main className="content" data-tab={tab} key={`${space}-${tab}`}>
              {data === undefined ? (
                sync.ready ? null : <p className="hint">Getting your data…</p>
              ) : tab === 'today' ? (
                <TodayScreen {...screenProps} onHabits={() => setTab('habits')} onLater={(task) => setSheet({ kind: 'later', task })} />
              ) : tab === 'tomorrow' ? (
                <TomorrowScreen {...screenProps} />
              ) : tab === 'habits' ? (
                <HabitsScreen
                  habits={habits}
                  doneDays={doneDays}
                  today={today}
                  onOpen={screenProps.onHabit}
                  onNew={() => setPage({ kind: 'new-habit' })}
                />
              ) : (
                <HistoryScreen {...screenProps} habits={allHabits} notes={data.notes} />
              )}
            </main>
            {tab === 'today' || tab === 'tomorrow' ? (
              <AddBox key={tab} space={space} today={today} defaultDate={tab === 'today' ? today : tomorrow} notify={notify} />
            ) : null}
          </>
        )}
        <Toast message={toast} onClose={() => setToast(null)} />
      </div>
      {sheet?.kind === 'edit' ? (
        <EditTaskSheet task={sheet.task} notify={notify} onClose={() => setSheet(null)} />
      ) : null}
      {sheet?.kind === 'later' ? (
        <LaterSheet task={sheet.task} today={today} notify={notify} onClose={() => setSheet(null)} />
      ) : null}
    </div>
  );
}
