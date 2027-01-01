import { expect, it } from 'vitest';
import { exportAll, getSafetyCopy, importAll, undoImport } from '../src/data/backup';
import { addHabit, listDoneDays, listHabits, setHabitDone } from '../src/data/habits';
import { saveNote } from '../src/data/notes';
import { addTask, listTasks } from '../src/data/tasks';
import { BackupError, createBackup, describeBackup, readBackup, type Backup, type BackupData } from '../src/domain/backup';

/** What the person sees: an import marks extra records deleted and gives the rest a new time. */
const visible = (data: BackupData) =>
  Object.values(data).map((rows: { id: string; deletedAt: number | null }[]) =>
    rows
      .filter((r) => r.deletedAt === null)
      .map((r) => ({ ...r, updatedAt: 0 }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  );

const now = new Date('2027-01-01T09:00:00Z');

async function fill() {
  await addTask({ space: 'work', title: 'Report "Q4" & café', date: '2027-01-02' });
  await addHabit('work', {
    name: 'Inbox', colour: 'coral', icon: 'pencil', remindAt: '09:30', schedule: { type: 'weekdays', days: [0, 4] },
  }, '2027-01-01');
  await setHabitDone((await listHabits('work'))[0]!, '2027-01-01', true);
  await saveNote('work', '2027-01-01', 'Good start');
  await saveNote('personal', '2027-01-01', 'Gone');
  await saveNote('personal', '2027-01-01', '');
}

it('brings everything back exactly, replaces later changes and can be undone', async () => {
  await fill();
  const before = await exportAll();
  const json = JSON.stringify(createBackup(before, now));
  const backup = readBackup(json);
  expect(backup.data).toEqual(before);
  expect(describeBackup(backup.data)).toBe('1 task, 6 habits and 1 note');

  await addTask({ space: 'work', title: 'Added later', date: '2027-01-03' });
  const later = await exportAll();
  await importAll(backup.data);
  expect(visible(await exportAll())).toEqual(visible(before));
  expect((await listDoneDays('work')).size).toBe(1);

  await undoImport();
  expect(visible(await exportAll())).toEqual(visible(later));
  expect(await listTasks('work')).toHaveLength(2);
  expect(await getSafetyCopy()).toBeNull();
});

it('refuses anything damaged', async () => {
  const good = JSON.stringify(createBackup(await exportAll(), now));
  const broken = (edit: (b: Backup) => void) => {
    const copy = JSON.parse(good) as Backup;
    edit(copy);
    return () => readBackup(JSON.stringify(copy));
  };
  const any = (value: unknown) => value as never;
  expect(() => readBackup('hello')).toThrow('not a Daybook backup');
  expect(() => readBackup('null')).toThrow('not a Daybook backup');
  expect(() => readBackup('{"tasks":[]}')).toThrow('not a Daybook backup');
  expect(broken((b) => { b.version = any(2); })).toThrow('newer version');
  for (const edit of [
    (b: Backup) => { b.data.tasks = any(undefined); },
    (b: Backup) => { b.data.tasks[0]!.date = '2027-02-30'; },
    (b: Backup) => { b.data.tasks[0]!.space = any('other'); },
    (b: Backup) => { b.data.tasks[0]!.title = any(5); },
    (b: Backup) => { b.data.tasks[0]!.remindAt = '25:00'; },
    (b: Backup) => { b.data.tasks.push(b.data.tasks[0]!); },
    (b: Backup) => { b.data.habits[0]!.schedules = []; },
    (b: Backup) => { b.data.habits[0]!.schedules[0]!.schedule = { type: 'weekly', times: 0 }; },
    (b: Backup) => { b.data.habitLogs[0]!.habitId = 'missing'; },
    (b: Backup) => { b.exportedAt = 'soon'; },
  ]) {
    expect(broken(edit)).toThrow(BackupError);
  }
});
