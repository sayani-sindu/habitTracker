import { expect, test, type Page } from './fixtures';
import { checkLayout } from './layout';

const tab = (page: Page, name: string) => page.getByLabel('Main').getByRole('button', { name }).tap();
async function add(page: Page, title: string) {
  await page.getByLabel('New task').fill(title);
  await page.getByLabel('New task').press('Enter');
}

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-31T09:00:00+05:30') });
  await page.goto('/');
});

test('logs ticks by day, with notes kept apart for each space', async ({ page }) => {
  await tab(page, 'History');
  await expect(page.getByText('Tasks and habits you tick are saved here.')).toBeVisible();
  await tab(page, 'Today');
  await add(page, 'Laundry');
  await page.getByRole('checkbox', { name: 'Laundry' }).tap();
  await tab(page, 'Habits');
  await page.getByRole('checkbox', { name: 'Night skincare' }).tap();
  await tab(page, 'History');
  const note = page.getByLabel('Note for Today, Thu 31 Dec');
  await note.fill('Slow day, but finished the laundry and then went for a long walk by the river.');
  await note.press('Enter');
  await expect(note).not.toBeFocused();

  await page.clock.fastForward('24:00:00');
  await expect(page.getByLabel('Note for Today, Fri 1 Jan')).toHaveValue('');
  await expect(page.getByLabel('Note for Thu 31 Dec')).toHaveValue(/^Slow day/);
  await tab(page, 'Today');
  await add(page, 'Pay phone bill');
  await page.getByRole('checkbox', { name: 'Pay phone bill' }).tap();
  await tab(page, 'Habits');
  await page.getByRole('checkbox', { name: 'Morning skincare' }).tap();
  await tab(page, 'History');
  await page.reload();
  await tab(page, 'History');

  await expect(page.getByText('Week of 28 Dec')).toBeVisible();
  await expect(page.getByText('2tasks done')).toBeVisible();
  await expect(page.getByText('2 of 3')).toBeVisible(); // morning skincare was missed on Thursday
  await expect(page.getByRole('region').nth(1)).toContainText('Laundry');
  await expect(page.getByLabel('Note for Thu 31 Dec')).toHaveValue(/river\.$/);
  await page.screenshot({ path: 'test-results/shots/history.png' });
  await checkLayout(page);

  await page.getByRole('button', { name: 'Work', exact: true }).tap();
  await expect(page.getByText('Laundry')).toHaveCount(0);
  await expect(page.getByText('Slow day')).toHaveCount(0);
});

test('unticks with undo, and keeps ticks of a deleted habit', async ({ page }) => {
  await add(page, 'Laundry');
  await page.getByRole('checkbox', { name: 'Laundry' }).tap();
  await tab(page, 'Habits');
  await page.getByRole('checkbox', { name: 'Night skincare' }).tap();
  await page.clock.fastForward('24:00:00');
  await tab(page, 'History');
  const thursday = page.getByRole('region', { name: 'Thu 31 Dec' });
  await thursday.getByRole('checkbox', { name: 'Laundry' }).tap();
  await expect(page.getByText('Laundry')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(thursday.getByText('Laundry')).toBeVisible();

  await thursday.getByRole('button', { name: 'Night skincare' }).tap();
  await page.getByRole('button', { name: 'Delete' }).tap();
  await expect(thursday.getByRole('button', { name: 'Night skincare' })).toBeDisabled();
  await tab(page, 'Habits');
  await expect(page.getByText('4 active')).toBeVisible();
  await expect(page.getByText('Night skincare')).toHaveCount(0);
});
