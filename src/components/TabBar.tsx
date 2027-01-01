import { CalendarDays, ListTodo, Repeat, Settings } from 'lucide-react';
import { Brand } from './Brand';

const TABS = [
  { id: 'tasks', label: 'Tasks', Icon: ListTodo },
  { id: 'habits', label: 'Habits', Icon: Repeat },
  { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
  { id: 'settings', label: 'Settings', Icon: Settings },
] as const;

export type Tab = (typeof TABS)[number]['id'];

export function TabBar({ tab, onTab }: { tab: Tab; onTab: (tab: Tab) => void }) {
  return (
    <nav className="tabs" aria-label="Main">
      <Brand />
      {TABS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-current={tab === id ? 'page' : undefined}
          onClick={() => onTab(id)}
        >
          <Icon size={19} aria-hidden />
          {label}
        </button>
      ))}
    </nav>
  );
}
