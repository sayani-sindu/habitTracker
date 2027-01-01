import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useRef, useState } from 'react';
import { checkSession } from '../data/auth';
import { db } from '../data/db';
import { supabaseRemote } from '../data/remote';
import { getLastSynced, getOwner, setOwner, syncOnce } from '../data/sync';

const AFTER_CHANGE = 1000;
const WHILE_OPEN = 60_000;

export type Sync = {
  state: 'syncing' | 'synced' | 'offline' | 'failed';
  /** Changes not yet on the server. */
  pending: number;
  lastSynced: number | null;
  /** False until this device has either synced once or tried to. */
  ready: boolean;
  syncNow: () => Promise<void>;
};

/** Keeps the phone and the server in step: after changes, when shown, when back online, and every minute. */
export function useSync(userId: string, onSessionEnded: () => void): Sync {
  const [state, setState] = useState<Sync['state']>('syncing');
  const [tried, setTried] = useState(false);
  const running = useRef<Promise<void> | null>(null);
  const claimed = useRef(false);
  const ended = useRef(onSessionEnded);
  ended.current = onSessionEnded;

  const newest = useLiveQuery(async () => {
    const entries = await db.outbox.toArray();
    return { count: entries.length, latest: Math.max(0, ...entries.map((e) => e.updatedAt)) };
  });
  const lastSynced = useLiveQuery(getLastSynced);

  const syncNow = useCallback(() => {
    running.current ??= (async () => {
      if (!navigator.onLine) return setState('offline');
      setState('syncing');
      try {
        // The phone can clear the database but keep the login. Only on the first run, because
        // after that a missing owner means the person logged out.
        if (!claimed.current && !(await getOwner())) await setOwner(userId);
        claimed.current = true;
        const session = await checkSession();
        if (session === 'ended') return ended.current();
        if (session === 'unavailable') return setState(navigator.onLine ? 'failed' : 'offline');
        await syncOnce(supabaseRemote, userId);
        setState('synced');
      } catch {
        setState(navigator.onLine ? 'failed' : 'offline');
      }
    })().finally(() => {
      running.current = null;
      setTried(true);
    });
    return running.current;
  }, [userId]);

  useEffect(() => {
    const whenShown = () => {
      if (document.visibilityState === 'visible') void syncNow();
    };
    whenShown();
    const timer = setInterval(whenShown, WHILE_OPEN);
    document.addEventListener('visibilitychange', whenShown);
    window.addEventListener('online', whenShown);
    window.addEventListener('offline', whenShown);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', whenShown);
      window.removeEventListener('online', whenShown);
      window.removeEventListener('offline', whenShown);
    };
  }, [syncNow]);

  // Waits for a pause in typing. `latest` changes with every edit, which restarts the wait.
  const count = newest?.count ?? 0;
  useEffect(() => {
    if (!count) return;
    const timer = setTimeout(() => void syncNow(), AFTER_CHANGE);
    return () => clearTimeout(timer);
  }, [count, newest?.latest, syncNow]);

  return {
    state,
    pending: count,
    lastSynced: lastSynced ?? null,
    ready: tried || typeof lastSynced === 'number',
    syncNow,
  };
}
