import type { DateKey } from '../domain/dates';
import type { Space } from '../domain/tasks';
import { db } from './db';
import { write } from './write';

export async function listNotes(space: Space): Promise<Map<DateKey, string>> {
  const notes = await db.notes.where('space').equals(space).toArray();
  return new Map(notes.filter((n) => n.deletedAt === null).map((n) => [n.date, n.text]));
}

/** Saving an empty note removes it. */
export async function saveNote(space: Space, date: DateKey, input: string): Promise<void> {
  const id = `${space}:${date}`;
  const text = input.trim();
  const now = Date.now();
  await write('notes', id, (existing) => {
    if (!existing && !text) return null;
    return {
      id,
      space,
      date,
      text,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      deletedAt: text ? null : now,
    };
  });
}
