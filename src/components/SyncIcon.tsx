import { CloudAlert, CloudCheck, CloudOff, CloudUpload } from 'lucide-react';
import type { Sync } from '../hooks/useSync';

const STATES = {
  synced: { Icon: CloudCheck, label: 'Synced' },
  syncing: { Icon: CloudUpload, label: 'Syncing' },
  offline: { Icon: CloudOff, label: 'Offline' },
  failed: { Icon: CloudAlert, label: 'Not synced' },
};

export const syncLabel = (state: Sync['state']) => STATES[state].label;

export function SyncIcon({ state }: { state: Sync['state'] }) {
  const { Icon, label } = STATES[state];
  return (
    <span className="sync-icon" role="img" aria-label={label}>
      <Icon size={18} aria-hidden />
    </span>
  );
}
