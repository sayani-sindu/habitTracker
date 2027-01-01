import { supabase } from './supabase';
import type { Rows, TableName } from './write';

/** What syncing needs from a server. Tests use an in-memory one. */
export type Remote = {
  /** Changes after `rev`, oldest first. Empty when there are no more. */
  pull<K extends TableName>(table: K, rev: number): Promise<{ row: Rows[K]; rev: number }[]>;
  push<K extends TableName>(table: K, rows: Rows[K][]): Promise<void>;
};

const PAGE = 1000;
/** Fail quickly and show it. The app tries again by itself every minute. */
const timeLimit = () => AbortSignal.timeout(15_000);
const serverTable = (table: TableName) => (table === 'habitLogs' ? 'habit_logs' : table);
const toSnake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const toCamel = (key: string) => key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
const renameKeys = (row: object, rename: (key: string) => string) =>
  Object.fromEntries(Object.entries(row).map(([key, value]) => [rename(key), value]));

export const supabaseRemote: Remote = {
  async pull<K extends TableName>(table: K, rev: number) {
    const { data, error } = await supabase
      .from(serverTable(table))
      .select('*')
      .gt('rev', rev)
      .order('rev')
      .limit(PAGE)
      .retry(false)
      .abortSignal(timeLimit());
    if (error) throw new Error(error.message);
    return data.map(({ rev: rowRev, user_id: _user, ...row }) => ({
      row: renameKeys(row, toCamel) as Rows[K],
      rev: rowRev as number,
    }));
  },
  async push(table, rows) {
    const { error } = await supabase
      .from(serverTable(table))
      .upsert(rows.map((row) => renameKeys(row, toSnake)), { onConflict: 'user_id,id', defaultToNull: false })
      .retry(false)
      .abortSignal(timeLimit());
    if (error) throw new Error(error.message);
  },
};
