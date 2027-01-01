import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { AddBox } from './components/AddBox';
import { Header } from './components/Header';
import { TabBar, type Tab } from './components/TabBar';
import { Toast, type ToastMessage } from './components/Toast';
import { listTasks } from './data/tasks';
import { addDays, formatShort } from './domain/dates';
import { todayTasks, tomorrowTasks, type Task } from './domain/tasks';
import { useKeyboardInset } from './hooks/useKeyboardInset';
import { useSpace } from './hooks/useSpace';
import { useToday } from './hooks/useToday';
import { ComingSoon } from './screens/ComingSoon';
import { EditTaskSheet } from './screens/EditTaskSheet';
import { LaterSheet } from './screens/LaterSheet';
import { TodayScreen } from './screens/TodayScreen';
import { TomorrowScreen } from './screens/TomorrowScreen';

type OpenSheet = { kind: 'edit' | 'later'; task: Task } | null;

export function App() {
  useKeyboardInset();
  const today = useToday();
  const [space, setSpace] = useSpace();
  const [tab, setTab] = useState<Tab>('today');
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const tasks = useLiveQuery(() => listTasks(space), [space]);

  const notify = (text: string, undo?: () => void) => setToast({ id: Date.now(), text, undo });
  const list = tasks ?? [];
  const planned = todayTasks(list, space, today);
  const done = planned.filter((t) => t.doneOn !== null).length;
  const tomorrow = addDays(today, 1);

  const header = {
    today: {
      title: 'Today',
      detail: planned.length
        ? `${formatShort(today)}, ${done} of ${planned.length} done`
        : formatShort(today),
      progress: planned.length ? done / planned.length : 0,
    },
    tomorrow: {
      title: 'Tomorrow',
      detail: `${formatShort(tomorrow)}, ${tomorrowTasks(list, space, today).length} planned`,
    },
    habits: { title: 'Habits', detail: 'Coming next' },
    history: { title: 'History', detail: 'Coming soon' },
  }[tab];

  const screenProps = {
    tasks: list,
    space,
    today,
    notify,
    onEdit: (task: Task) => setSheet({ kind: 'edit', task }),
  };

  return (
    <div className="app">
      <Header {...header} space={space} onSpace={setSpace} />
      <main className="content" key={`${space}-${tab}`}>
        {tasks === undefined ? null : tab === 'today' ? (
          <TodayScreen {...screenProps} onLater={(task) => setSheet({ kind: 'later', task })} />
        ) : tab === 'tomorrow' ? (
          <TomorrowScreen {...screenProps} />
        ) : (
          <ComingSoon name={header.title} />
        )}
      </main>
      <Toast message={toast} onClose={() => setToast(null)} />
      {tab === 'today' || tab === 'tomorrow' ? (
        <AddBox key={tab} space={space} today={today} defaultDay={tab} notify={notify} />
      ) : null}
      <TabBar tab={tab} onTab={setTab} />
      {sheet?.kind === 'edit' ? (
        <EditTaskSheet task={sheet.task} notify={notify} onClose={() => setSheet(null)} />
      ) : null}
      {sheet?.kind === 'later' ? (
        <LaterSheet task={sheet.task} today={today} notify={notify} onClose={() => setSheet(null)} />
      ) : null}
    </div>
  );
}
