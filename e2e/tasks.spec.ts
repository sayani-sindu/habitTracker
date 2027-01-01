import { expect, test, type Page } from './fixtures';
import { checkLayout } from './layout';

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/shots/${name}.png` });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-01T09:00:00+05:30') });
  // Work has no sample habits, so the counts below are only tasks.
  await page.addInitScript(() => {
    if (!localStorage.getItem('daybook:space')) localStorage.setItem('daybook:space', 'work');
  });
  await page.goto('/');
});

async function add(page: Page, title: string) {
  await page.getByLabel('New task').fill(title);
  await page.getByLabel('New task').press('Enter');
  await expect(page.getByLabel('New task')).toHaveValue('');
}

test('adds several tasks in a row, ticks, unticks and survives a reload', async ({ page }) => {
  await shot(page, 'empty');
  await add(page, 'Pay phone bill');
  await expect(page.getByLabel('New task')).toBeFocused();
  await add(page, 'Buy groceries');
  const box = page.getByRole('checkbox', { name: 'Pay phone bill' });
  await box.tap();
  await expect(page.getByText('1 of 2 done')).toBeVisible();
  await page.reload();
  await expect(box).toBeChecked();
  await expect
    .poll(() => page.locator('.progress').evaluate((el) => el.firstElementChild!.clientWidth / el.clientWidth))
    .toBeCloseTo(0.5, 1);
  await shot(page, 'today');
  await box.tap();
  await expect(page.getByText('0 of 2 done')).toBeVisible();
});

test('keeps spaces apart and reopens the last one', async ({ page }) => {
  await page.getByRole('button', { name: 'Personal', exact: true }).tap();
  await add(page, 'Personal thing');
  await page.getByRole('button', { name: 'Work', exact: true }).tap();
  await expect(page.getByText('Personal thing')).toHaveCount(0);
  await add(page, 'Work thing');
  await page.reload();
  await expect(page.getByText('Work thing')).toBeVisible();
  await expect(page.getByText('Personal thing')).toHaveCount(0);
});

test('tomorrow becomes today at midnight, then a leftover that can be moved or dropped', async ({ page }) => {
  await page.getByLabel('Add to').getByRole('button', { name: 'Tomorrow' }).tap();
  await add(page, 'Send report to manager');
  await add(page, 'Update tracker');
  await expect(page.getByText('Added to Tomorrow')).toBeVisible();
  await expect(page.getByText('Update tracker')).toHaveCount(0);

  await page.clock.fastForward('15:01:00');
  await expect(page.getByText('0 of 2 done')).toBeVisible();

  await expect(page.getByLabel('Add to').getByRole('button', { name: 'Today' })).toHaveAttribute('aria-pressed', 'true');

  await page.clock.fastForward('24:00:00');
  await expect(page.getByText('Left from yesterday')).toHaveCount(2);
  await shot(page, 'leftover');

  const report = page.getByRole('region', { name: 'Unfinished: Send report to manager' });
  await report.getByRole('button', { name: 'Later' }).tap();
  await page.getByRole('button', { name: 'Wed 6 Jan' }).tap();
  await shot(page, 'later');
  await page.getByRole('button', { name: 'Move to Wed 6 Jan' }).tap();
  await expect(report).toHaveCount(0);

  const tracker = page.getByRole('region', { name: 'Unfinished: Update tracker' });
  await tracker.getByRole('button', { name: 'Drop' }).tap();
  await expect(tracker).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).tap();
  await tracker.getByRole('button', { name: 'Today', exact: true }).tap();
  await expect(page.getByText('0 of 1 done')).toBeVisible();

  await page.getByLabel('Main').getByRole('button', { name: 'Tomorrow' }).tap();
  await expect(page.getByText('Wed 6 Jan')).toBeVisible();
  await expect(page.getByLabel('Add to').getByRole('button', { name: 'Tomorrow' })).toHaveAttribute('aria-pressed', 'true');
  await shot(page, 'tomorrow');
});

test('edits, reschedules and deletes with undo', async ({ page }) => {
  await add(page, 'Buy groceries');
  await page.getByRole('button', { name: 'Edit Buy groceries' }).tap();
  await expect(page.getByLabel('Task', { exact: true })).not.toBeFocused();
  await page.getByLabel('Task', { exact: true }).fill('Buy fruit');
  await page.getByLabel('Reminder').fill('18:00');
  await shot(page, 'edit');
  await page.getByRole('button', { name: 'Save' }).tap();
  await expect(page.getByText('6:00 pm')).toBeVisible();

  await page.getByRole('button', { name: 'Edit Buy fruit' }).tap();
  await page.getByRole('button', { name: 'Delete task' }).tap();
  await expect(page.getByText('Nothing here yet')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(page.getByText('Buy fruit')).toBeVisible();
});

test('fits 390 x 844, with big enough tap targets and input text', async ({ page }) => {
  await add(page, 'A very long task name that has to wrap onto another line without pushing anything off the screen');
  await checkLayout(page);
  await page.getByRole('button', { name: /^Edit A very long/ }).tap();
  await checkLayout(page);
});

test('adds a task to any date', async ({ page }) => {
  await page.getByLabel('New task').fill('Renew insurance');
  await shot(page, 'typing');
  await checkLayout(page);
  await page.getByRole('button', { name: 'Pick a date' }).tap();
  await expect(page.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  await checkLayout(page);
  await page.getByRole('button', { name: 'Next month' }).tap();
  await page.getByRole('button', { name: 'Sun 14 Feb' }).tap();
  await expect(page.getByRole('button', { name: 'Change date, Sun 14 Feb' })).toBeVisible();
  await expect(page.getByLabel('New task')).toHaveValue('Renew insurance');
  await page.getByLabel('New task').press('Enter');
  await expect(page.getByText('Added to Sun 14 Feb')).toBeVisible();
  await expect(page.getByText('Renew insurance')).toHaveCount(0);

  await page.getByLabel('Main').getByRole('button', { name: 'Tomorrow' }).tap();
  await expect(page.getByText('Renew insurance')).toBeVisible();
  await expect(page.getByText('Sun 14 Feb', { exact: true })).toBeVisible();
});
