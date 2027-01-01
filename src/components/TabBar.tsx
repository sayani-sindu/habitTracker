import { CalendarDays, History, Repeat, Sun } from 'lucide-react';
import { Brand } from './Brand';

const TABS = [
  { id: 'today', label: 'Today', Icon: Sun },
  { id: 'tomorrow', label: 'Tomorrow', Icon: CalendarDays },
  { id: 'habits', label: 'Habits', Icon: Repeat },
  { id: 'history', label: 'History', Icon: History },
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
