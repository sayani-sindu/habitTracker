import type { DateKey } from '../domain/dates';
import type { Space } from '../domain/tasks';
import { db } from './db';

export async function listNotes(space: Space): Promise<Map<DateKey, string>> {
  const notes = await db.notes.where('space').equals(space).toArray();
  return new Map(notes.filter((n) => n.deletedAt === null).map((n) => [n.date, n.text]));
}

/** Saving an empty note removes it. */
export async function saveNote(space: Space, date: DateKey, input: string): Promise<void> {
  const id = `${space}:${date}`;
  const text = input.trim();
  const now = Date.now();
  await db.transaction('rw', db.notes, async () => {
    const existing = await db.notes.get(id);
    if (!existing && !text) return;
    await db.notes.put({
      id,
      space,
      date,
      text,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      deletedAt: text ? null : now,
    });
  });
}
