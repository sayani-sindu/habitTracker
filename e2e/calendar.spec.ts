import { expect, test } from './fixtures';
import { addTask as add, checkLayout, openTab } from './layout';

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-31T09:00:00+05:30') });
  await page.goto('/');
});

test('shows what was done each day, with notes kept apart for each space', async ({ page }) => {
  await add(page, 'Laundry');
  await page.getByRole('checkbox', { name: 'Laundry' }).tap();
  await openTab(page, 'Habits');
  await page.getByRole('checkbox', { name: 'Night skincare' }).tap();
  await openTab(page, 'Calendar');
  const note = page.getByLabel('Note for Today, Thu 31 Dec');
  await note.fill('Slow day, but finished the laundry and then went for a long walk by the river.');
  await note.press('Enter');
  await expect(note).not.toBeFocused();

  await page.clock.fastForward('24:00:00');
  await expect(page.getByLabel('Note for Today, Fri 1 Jan')).toHaveValue('');
  await openTab(page, 'Habits');
  await page.getByRole('checkbox', { name: 'Morning skincare' }).tap();
  await page.reload();
  await openTab(page, 'Calendar');
  await expect(page.getByText('This week: 1 task done, 2 of 3 habits kept')).toBeVisible(); // morning skincare was missed on Thursday

  await page.getByRole('button', { name: /^Thu 31 Dec, 1 task, 1 of \d habits done, note$/ }).tap();
  const thursday = page.getByRole('region', { name: 'Thu 31 Dec' });
  await expect(thursday.getByRole('checkbox', { name: 'Laundry' })).toBeChecked();
  await expect(thursday.getByText('Missed')).toBeVisible();
  await expect(page.getByLabel('Note for Thu 31 Dec')).toHaveValue(/river\.$/);
  await page.screenshot({ path: 'test-results/shots/calendar.png' });
  await checkLayout(page);
  await thursday.getByRole('checkbox', { name: 'Morning skincare' }).tap(); // forgotten yesterday
  await expect(thursday.getByText('Missed')).toHaveCount(0);

  await page.getByRole('button', { name: 'Work', exact: true }).tap();
  await expect(page.getByText('Laundry')).toHaveCount(0);
  await expect(page.getByLabel('Note for Thu 31 Dec')).toHaveValue('');
});

test('plans a task on a chosen day, and moves between months', async ({ page }) => {
  await openTab(page, 'Calendar');
  await page.getByRole('button', { name: 'Next month' }).tap();
  await expect(page.getByRole('heading', { name: 'January 2027' })).toBeVisible();
  await page.getByRole('button', { name: /^Sat 16 Jan/ }).tap();
  await expect(page.getByText('No tasks yet. Use New task to add one.')).toBeVisible();
  await add(page, 'Renew passport'); // the chosen day is already filled in
  const day = page.getByRole('region', { name: 'Sat 16 Jan' });
  await expect(day.getByText('Renew passport')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Sat 16 Jan, 1 task/ })).toBeVisible();

  await day.getByRole('checkbox', { name: 'Renew passport' }).tap();
  await expect(page.getByText('Done today')).toBeVisible();
  await expect(day.getByText('Renew passport')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(day.getByText('Renew passport')).toBeVisible();
  await day.getByRole('button', { name: 'Delete Renew passport' }).tap();
  await expect(day.getByText('Renew passport')).toHaveCount(0);

  await page.getByRole('region', { name: 'Month' }).getByRole('button', { name: 'Today' }).tap();
  await expect(page.getByRole('heading', { name: 'December 2026' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Today, Thu 31 Dec' })).toBeVisible();
});

test('unticks with undo, and keeps ticks of a deleted habit', async ({ page }) => {
  await add(page, 'Laundry');
  await page.getByRole('checkbox', { name: 'Laundry' }).tap();
  await openTab(page, 'Habits');
  await page.getByRole('checkbox', { name: 'Night skincare' }).tap();
  await page.clock.fastForward('24:00:00');
  await page.getByRole('button', { name: 'Delete Night skincare' }).tap();
  await expect(page.getByText('4 active')).toBeVisible();
  await openTab(page, 'Calendar');
  await page.getByRole('button', { name: /^Thu 31 Dec/ }).tap();
  const thursday = page.getByRole('region', { name: 'Thu 31 Dec' });
  await expect(thursday.getByRole('button', { name: 'Night skincare' })).toBeDisabled();
  await thursday.getByRole('checkbox', { name: 'Laundry' }).tap();
  await expect(thursday.getByRole('checkbox', { name: 'Laundry' })).not.toBeChecked();
  await thursday.getByRole('checkbox', { name: 'Laundry' }).tap();
  await expect(thursday.getByRole('checkbox', { name: 'Laundry' })).toBeChecked(); // still on Thursday
});
