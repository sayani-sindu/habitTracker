import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import type { Locator } from '@playwright/test';
import { addDays, type DateKey } from '../src/domain/dates';
import type { FakeServer } from './fakeServer';
import { expect, test, type Page } from './fixtures';

/**
 * Films the real app with made-up data, for the website. Every picture is saved with the time
 * it stays on screen, and scripts/make-clips.sh joins them into a video.
 */
const TODAY: DateKey = '2027-01-14'; // a Thursday
const day = (ago: number) => addDays(TODAY, -ago);

function seed(server: FakeServer) {
  const put = (table: string, rows: { id: string; [key: string]: unknown }[]) => {
    const map = new Map(server.tables.get(table));
    for (const row of rows) map.set(row.id, { created_at: map.size + 1, updated_at: 1, deleted_at: null, ...row, rev: ++server.rev });
    server.tables.set(table, map);
  };
  const task = (title: string, date: DateKey, done = false, space = 'personal') => ({
    id: `${space}-${title}-${date}`, space, title, date, remind_at: null, done_on: done ? date : null, dropped_on: null,
  });
  put('tasks', [
    task('Call the electrician', day(1)), task('Buy groceries', TODAY), task('Pay phone bill', TODAY),
    task('Water the plants', day(1), true), task('Cook for friends', day(1), true), task('Post the parcel', day(2), true),
    task('Return library books', day(2), true), task('Book train tickets', day(3), true),
    task('Send the invoice', TODAY, false, 'work'), task('Prepare Monday’s demo', TODAY, false, 'work'),
    task('Review the new designs', TODAY, true, 'work'),
  ]);
  const habit = (n: number, name: string, colour: string, icon: string, schedule: object) => ({
    id: `00000000-0000-4000-8000-00000000000${n}`, space: 'personal', name, colour, icon, pauses: [], remind_at: null,
    schedules: [{ from: '2026-12-14', schedule }],
  });
  put('habits', [
    habit(1, 'Morning walk', 'teal', 'footprints', { type: 'daily' }),
    habit(2, 'Read ten pages', 'purple', 'book', { type: 'daily' }),
    habit(3, 'Hair care', 'coral', 'scissors', { type: 'weekdays', days: [2, 6] }),
    habit(4, 'My project', 'amber', 'lightbulb', { type: 'weekly', times: 3 }),
    habit(5, 'Review budget', 'teal', 'wallet', { type: 'monthly', day: 1 }),
  ]);
  const ticks = (n: number, agos: number[]) => agos.map((ago) => {
    const habit_id = `00000000-0000-4000-8000-00000000000${n}`;
    return { id: `${habit_id}:${day(ago)}`, space: 'personal', habit_id, date: day(ago) };
  });
  const last = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
  put('habit_logs', [
    ...ticks(1, [...last(12), 15, 16, 18, 19]), ...ticks(2, [...last(5), 8, 9, 10, 12, 13]),
    ...ticks(3, [1, 4, 8, 11]), ...ticks(4, [1, 3, 6, 8, 10]), ...ticks(5, [13]),
  ]);
  put('notes', [
    { id: `personal:${day(1)}`, space: 'personal', date: day(1), text: 'Long day, but dinner with friends was worth it.' },
    { id: `personal:${day(2)}`, space: 'personal', date: day(2), text: 'Finally cleared the small jobs.' },
  ]);
}

class Film {
  private frames: string[] = [];
  private at = { x: 0, y: 0 };
  private folder: string;
  constructor(private page: Page, name: string) {
    this.folder = `node_modules/.clips/${name}`;
    rmSync(this.folder, { recursive: true, force: true });
    mkdirSync(this.folder, { recursive: true });
  }

  async start() {
    const size = this.page.viewportSize()!;
    this.at = { x: size.width * 0.6, y: size.height * 0.8 };
    await this.page.evaluate(() => {
      const dot = document.createElement('div');
      dot.id = 'pointer';
      dot.style.cssText = 'position:fixed;z-index:99;width:30px;height:30px;margin:-15px;border-radius:50%;background:#242424;opacity:.28;border:2px solid #fff;pointer-events:none';
      document.body.append(dot);
      Object.assign(window, { pointer: dot }); // kept, as closing a panel removes what is inside it
    });
    await this.point(this.at.x, this.at.y);
    await this.hold(900);
  }

  private async point(x: number, y: number, pressed = false) {
    this.at = { x, y };
    await this.page.evaluate(([px, py, down]) => {
      const dot = (window as unknown as { pointer: HTMLElement }).pointer;
      (document.querySelector('dialog[open]') ?? document.body).append(dot); // an open panel covers everything else
      Object.assign(dot.style, { left: `${px}px`, top: `${py}px`, transform: down ? 'scale(.7)' : 'none', opacity: down ? '.5' : '.28' });
    }, [x, y, pressed] as const);
  }

  async hold(ms: number) {
    const file = `${process.cwd()}/${this.folder}/${String(this.frames.length).padStart(4, '0')}.jpg`;
    await this.page.screenshot({ path: file, type: 'jpeg', quality: 94, animations: 'disabled', caret: 'initial' });
    this.frames.push(`${file}\t${ms}`);
  }

  async tap(target: Locator, rest = 900) {
    await target.scrollIntoViewIfNeeded();
    const box = (await target.boundingBox())!;
    const from = this.at;
    const to = { x: box.x + Math.min(box.width / 2, 90), y: box.y + box.height / 2 };
    for (let i = 1; i <= 9; i++) {
      const t = 1 - (1 - i / 9) ** 3;
      await this.point(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t);
      await this.hold(38);
    }
    await this.point(to.x, to.y, true);
    await this.hold(130);
    await target.click();
    await this.point(to.x, to.y);
    await this.page.waitForTimeout(120);
    await this.hold(rest);
  }

  async type(target: Locator, text: string) {
    for (const letter of text) {
      await target.press(letter === ' ' ? 'Space' : letter);
      await this.hold(75);
    }
    await this.hold(350);
  }

  async enter(target: Locator, rest = 900) {
    await target.press('Enter');
    await this.page.waitForTimeout(150);
    await this.hold(rest);
  }

  /** The last picture is also the still one shown before the video plays. */
  async end(name: string) {
    await this.hold(1600);
    writeFileSync(`${this.folder}/frames.txt`, this.frames.join('\n'));
    await this.page.evaluate(() => document.getElementById('pointer')?.remove());
    await this.page.screenshot({ path: `public/clips/${name}.jpg`, type: 'jpeg', quality: 80, animations: 'disabled' });
  }
}

const PHONE = { width: 390, height: 720 };
type Tools = { page: Page; film: Film; tab: (name: string) => Locator; box: (name: string) => Locator; input: Locator; add: Locator };

const CLIPS: { name: string; size: { width: number; height: number }; play: (t: Tools) => Promise<void> }[] = [
  {
    name: 'tour', size: { width: 1120, height: 680 },
    play: async ({ page, film, add, tab, box, input }) => {
      await film.tap(add, 300);
      await film.type(input, 'Book dentist');
      await film.enter(input);
      await film.tap(page.getByRole('region', { name: /Unfinished: Call/ }).getByRole('button', { name: 'Today', exact: true }));
      await film.tap(box('Pay phone bill'));
      await film.tap(tab('Habits'));
      await film.tap(box('Morning walk'));
      await film.tap(box('Read ten pages'), 1100);
      await film.tap(tab('Calendar'), 1800);
    },
  },
  {
    name: 'morning', size: PHONE,
    play: async ({ page, film, box }) => {
      await film.hold(700);
      await film.tap(page.getByRole('region', { name: /Unfinished: Call/ }).getByRole('button', { name: 'Today', exact: true }), 1200);
      await film.tap(box('Buy groceries'));
    },
  },
  {
    name: 'plan', size: PHONE,
    play: async ({ page, film, add, input }) => {
      await film.tap(add, 300);
      await film.type(input, 'Renew passport');
      await film.tap(page.getByRole('button', { name: 'Pick a date' }), 700);
      await film.tap(page.getByRole('button', { name: 'Fri 22 Jan' }), 600);
      await film.tap(page.getByRole('button', { name: 'Add task' }), 1000);
    },
  },
  {
    name: 'habits', size: PHONE,
    play: async ({ page, film, tab, box }) => {
      await film.tap(tab('Habits'), 500);
      await film.tap(box('Morning walk'));
      await film.tap(box('Read ten pages'));
      await film.tap(page.getByRole('button', { name: /^Morning walk/ }), 1600);
    },
  },
  {
    name: 'calendar', size: PHONE,
    play: async ({ page, film, tab, box }) => {
      await film.tap(box('Buy groceries'), 500);
      await film.tap(tab('Calendar'), 1200);
      const note = page.getByLabel(/^Note for Today/);
      await film.tap(note, 250);
      await film.type(note, 'Quiet day. Good walk.');
      await film.enter(note, 900);
    },
  },
  {
    name: 'spaces', size: PHONE,
    play: async ({ page, film, box }) => {
      await film.tap(page.getByRole('button', { name: 'Work', exact: true }), 1300);
      await film.tap(box('Send the invoice'), 1000);
      await film.tap(page.getByRole('button', { name: 'Personal', exact: true }), 900);
    },
  },
];

for (const { name, size, play } of CLIPS) {
  test(`clip ${name}`, async ({ page, server }) => {
    test.setTimeout(90_000);
    seed(server);
    await page.setViewportSize(size);
    await page.clock.install({ time: new Date(`${TODAY}T09:00:00+05:30`) });
    await page.goto('/');
    await expect(page.getByText('Left from yesterday')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Synced', exact: true })).toBeVisible();
    const film = new Film(page, name);
    await film.start();
    await play({
      page, film, input: page.getByLabel('Task', { exact: true }), add: page.getByRole('button', { name: 'New task' }),
      tab: (label) => page.getByLabel('Main').getByRole('button', { name: label }),
      box: (label) => page.getByRole('checkbox', { name: label }),
    });
    await film.end(name);
  });
}
