import { expect, test, type Page } from './fixtures';
import { addTask as add, checkLayout, openTab } from './layout';

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/shots/${name}.png` });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-01T09:00:00+05:30') });
  // Work has no sample habits, so the counts below are only tasks.
  await page.addInitScript(() => {
    if (!localStorage.getItem('daybook:space')) localStorage.setItem('daybook:space', 'work');
  });
  await page.goto('/');
});


test('adds several tasks in a row, ticks, unticks and survives a reload', async ({ page }) => {
  await shot(page, 'empty');
  await page.getByRole('button', { name: 'New task' }).tap();
  const name = page.getByLabel('Task', { exact: true });
  await expect(name).toBeFocused();
  await name.fill('Pay phone bill');
  await page.getByRole('button', { name: 'Add and write another' }).tap();
  await expect(page.getByText('Added to Today: Pay phone bill')).toBeVisible();
  await expect(name).toHaveValue('');
  await expect(name).toBeFocused();
  await name.fill('Buy groceries');
  await page.getByRole('button', { name: 'Add task' }).tap();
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
  for (const title of ['Send report to manager', 'Update tracker']) {
    await page.getByRole('button', { name: 'New task' }).tap();
    await page.getByRole('button', { name: 'Tomorrow' }).tap();
    await page.getByLabel('Task', { exact: true }).fill(title);
    await page.getByRole('button', { name: 'Add task' }).tap();
  }
  await expect(page.getByText('Added to Tomorrow')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Tomorrow' }).getByRole('listitem')).toHaveCount(2);

  await page.clock.fastForward('15:01:00');
  await expect(page.getByText('0 of 2 done')).toBeVisible();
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

  await expect(page.getByRole('region', { name: 'Wed 6 Jan' }).getByText('Send report to manager')).toBeVisible();
});

test('edits, reschedules and deletes with undo', async ({ page }) => {
  await add(page, 'Buy groceries');
  await page.getByRole('button', { name: 'Edit Buy groceries' }).tap();
  await expect(page.getByLabel('Task', { exact: true })).not.toBeFocused();
  await page.getByLabel('Task', { exact: true }).fill('Buy fruit');
  await page.getByLabel('Reminder (optional)').fill('18:00');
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

test('adds a task to any date, where it can be seen straight away', async ({ page }) => {
  await page.getByRole('button', { name: 'New task' }).tap();
  await page.getByLabel('Task', { exact: true }).fill('Renew insurance');
  await shot(page, 'new-task');
  await checkLayout(page);
  await page.getByRole('button', { name: 'Pick a date' }).tap();
  await expect(page.getByRole('button', { name: 'Previous month' })).toBeDisabled();
  await checkLayout(page);
  await shot(page, 'new-task-date');
  await page.getByRole('button', { name: 'Sat 16 Jan' }).tap();
  await page.getByRole('button', { name: 'Add task' }).tap();
  await expect(page.getByText('Added to Sat 16 Jan')).toBeVisible();
  const day = page.getByRole('region', { name: 'Sat 16 Jan' });
  await expect(day.getByText('Renew insurance')).toBeVisible();
  await day.getByRole('button', { name: 'Delete Renew insurance' }).tap();
  await expect(day).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(day.getByText('Renew insurance')).toBeVisible();
});

test('saves ₹1 more each day until 31 December', async ({ page, server }) => {
  await page.getByRole('button', { name: 'New task' }).tap();
  await page.getByRole('button', { name: 'Daily savings' }).tap();
  await expect(page.getByLabel('Task', { exact: true })).toHaveValue('Save');
  await expect(page.getByLabel('Last day')).toHaveValue('2027-12-31');
  await expect(page.getByLabel('Reminder (optional)')).toHaveValue('20:00');
  await expect(page.getByText('₹1 on Fri 1 Jan, then ₹1 more each day, up to ₹365 on Fri 31 Dec.')).toBeVisible();
  await expect(page.getByText('₹66,795')).toBeVisible();
  await checkLayout(page);
  await shot(page, 'savings-new');
  await page.getByRole('button', { name: 'Add task' }).tap();
  await expect(page.getByText('Added for 365 days')).toBeVisible();

  await page.getByRole('region', { name: 'Today' }).getByRole('checkbox', { name: 'Save ₹1' }).tap();
  await expect(page.getByRole('region', { name: 'Tomorrow' }).getByText('Save ₹2')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Every day' }).getByText('Save ₹2 to ₹365')).toBeVisible();
  await expect(page.getByText('Save ₹3')).toHaveCount(0); // the list stays short
  await checkLayout(page);
  await shot(page, 'savings');
  await page.clock.fastForward(1500);
  await expect.poll(() => server.rows('tasks').length).toBe(365);

  expect(server.rows('tasks').every((t) => t.remind_at === '20:00')).toBe(true);

  await page.getByRole('button', { name: 'Edit all days of Save ₹2 to ₹365' }).tap();
  await checkLayout(page);
  await shot(page, 'daily');
  await page.getByLabel('Reminder (optional)').fill('21:30');
  await page.getByRole('button', { name: 'Save for all days' }).tap();
  await expect(page.getByRole('region', { name: 'Every day' }).getByText('9:30 pm')).toBeVisible();

  await openTab(page, 'Calendar');
  await page.getByRole('button', { name: /^Sat 16 Jan, 1 task/ }).tap();
  await expect(page.getByRole('region', { name: 'Sat 16 Jan' }).getByText('Save ₹16')).toBeVisible();

  await openTab(page, 'Tasks');
  await page.getByRole('button', { name: 'Delete all days of Save ₹2 to ₹365' }).tap();
  await expect(page.getByText('364 days deleted')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Tomorrow' })).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Save ₹1' })).toBeChecked(); // what was saved stays
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(page.getByRole('region', { name: 'Tomorrow' }).getByText('Save ₹2')).toBeVisible();
});
