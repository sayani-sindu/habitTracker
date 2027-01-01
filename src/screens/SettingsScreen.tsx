import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Undo2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { PushSettings } from '../components/PushSettings';
import { Sheet } from '../components/Sheet';
import { syncLabel } from '../components/SyncIcon';
import { logOut, type User } from '../data/auth';
import { exportAll, getSafetyCopy, importAll, undoImport } from '../data/backup';
import { db } from '../data/db';
import { saveFile } from '../data/saveFile';
import { BackupError, createBackup, describeBackup, readBackup, type BackupData } from '../domain/backup';
import { formatShort, toDateKey, type DateKey } from '../domain/dates';
import type { Sync } from '../hooks/useSync';

const LAST_BACKUP = 'daybook:last-backup';

type Props = {
  user: User;
  sync: Sync;
  today: DateKey;
  notify: (text: string) => void;
  onLoggedOut: () => void;
};
type Pending = { kind: 'import'; from: DateKey; data: BackupData } | { kind: 'undo'; from: DateKey; data: BackupData };

function syncDetail({ state, pending, lastSynced }: Sync): string {
  if (state !== 'synced' && pending) return `${pending} ${pending === 1 ? 'change' : 'changes'} waiting`;
  if (lastSynced === null) return 'Not synced yet';
  const minutes = Math.floor((Date.now() - lastSynced) / 60_000);
  if (minutes < 1) return 'Last synced just now';
  if (minutes < 60) return `Last synced ${minutes} min ago`;
  return `Last synced ${formatShort(toDateKey(new Date(lastSynced)))}`;
}

export function SettingsScreen({ user, sync, today, notify, onLoggedOut }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const [lastBackup, setLastBackup] = useState(() => localStorage.getItem(LAST_BACKUP));
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmLogOut, setConfirmLogOut] = useState(false);
  const safetyCopy = useLiveQuery(getSafetyCopy);

  /** Sends waiting changes first. Logging out clears the device, so unsent ones would be lost. */
  async function startLogOut() {
    setLoggingOut(true);
    if (sync.pending) await sync.syncNow();
    if (await db.outbox.count()) {
      setLoggingOut(false);
      setConfirmLogOut(true);
      return;
    }
    await finishLogOut();
  }

  async function finishLogOut() {
    await logOut();
    localStorage.removeItem(LAST_BACKUP);
    onLoggedOut();
  }

  async function exportBackup() {
    setError('');
    try {
      const backup = createBackup(await exportAll(), new Date());
      if (!(await saveFile(`daybook-backup-${today}.json`, JSON.stringify(backup, null, 2)))) return;
      localStorage.setItem(LAST_BACKUP, today);
      setLastBackup(today);
      notify('Backup exported');
    } catch {
      setError('Could not export. Try again.');
    }
  }

  async function choose(chosen: File) {
    setError('');
    try {
      const backup = readBackup(await chosen.text());
      setPending({ kind: 'import', from: toDateKey(new Date(backup.exportedAt)), data: backup.data });
    } catch (e) {
      setError(e instanceof BackupError ? e.message : 'Could not read this file.');
    }
  }

  async function confirm(action: Pending) {
    setPending(null);
    try {
      await (action.kind === 'import' ? importAll(action.data) : undoImport());
      notify(action.kind === 'import' ? 'Backup imported' : 'Import undone');
    } catch {
      setError('Could not finish. Nothing was changed.');
    }
  }

  return (
    <>
      <PageHeader title="Settings" detail={user.email} />
      <main className="content narrow">
        <ul className="settings">
          <li>
            <button type="button" onClick={() => void sync.syncNow()}>
              <span>
                Sync
                <small>{syncDetail(sync)}</small>
              </span>
              <small>{syncLabel(sync.state)}</small>
            </button>
          </li>
          <PushSettings notify={notify} onError={setError} />
          <li>
            <button type="button" onClick={() => void exportBackup()}>
              <span>
                Export backup
                <small>{lastBackup ? `Last exported ${formatShort(lastBackup)}` : 'Not exported yet'}</small>
              </span>
              <Download size={20} aria-hidden />
            </button>
          </li>
          <li>
            <button type="button" onClick={() => file.current?.click()}>
              <span>
                Import backup
                <small>Replaces everything in Work and Personal</small>
              </span>
              <Upload size={20} aria-hidden />
            </button>
            <input
              ref={file}
              type="file"
              hidden
              accept=".json,application/json"
              aria-label="Backup file"
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                e.target.value = ''; // so the same file can be chosen again
                if (chosen) void choose(chosen);
              }}
            />
          </li>
          {safetyCopy ? (
            <li>
              <button
                type="button"
                onClick={() =>
                  setPending({ kind: 'undo', from: toDateKey(new Date(safetyCopy.savedAt)), data: safetyCopy.data })
                }
              >
                <span>
                  Undo last import
                  <small>Imported {formatShort(toDateKey(new Date(safetyCopy.savedAt)))}</small>
                </span>
                <Undo2 size={20} aria-hidden />
              </button>
            </li>
          ) : null}
          <li>
            <div>
              <span>Time zone</span>
              <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
            </div>
          </li>
        </ul>
        {error ? <p className="error" role="alert">{error}</p> : null}
      </main>
      <footer className="page-actions">
        <button type="button" className="danger" disabled={loggingOut} onClick={() => void startLogOut()}>
          {loggingOut ? 'Logging out…' : 'Log out'}
        </button>
      </footer>
      {confirmLogOut ? (
        <Sheet title="Log out now?" onClose={() => setConfirmLogOut(false)}>
          <p className="sheet-text">
            Some changes have not synced. Logging out removes them from this device for good. Connect to the
            internet first, or export a backup.
          </p>
          <button type="button" className="danger" onClick={() => void finishLogOut()}>Log out and lose changes</button>
          <button type="button" className="secondary cancel" onClick={() => setConfirmLogOut(false)}>Cancel</button>
        </Sheet>
      ) : null}
      {pending ? (
        <Sheet title={pending.kind === 'import' ? 'Replace everything?' : 'Undo the import?'} onClose={() => setPending(null)}>
          <p className="sheet-text">
            {pending.kind === 'import'
              ? `This backup from ${formatShort(pending.from)} has ${describeBackup(pending.data)}. It replaces everything in Work and Personal. You can undo it in Settings.`
              : `This brings back the ${describeBackup(pending.data)} you had before the import on ${formatShort(pending.from)}. Anything added since then is lost.`}
          </p>
          <button type="button" className="primary" onClick={() => void confirm(pending)}>
            {pending.kind === 'import' ? 'Replace everything' : 'Undo import'}
          </button>
          <button type="button" className="secondary cancel" onClick={() => setPending(null)}>Cancel</button>
        </Sheet>
      ) : null}
    </>
  );
}
