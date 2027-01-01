import { expect, test, type Page } from './fixtures';
import { addTask as add, checkLayout, openTab } from './layout';

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/shots/${name}.png` });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-01T09:00:00+05:30') }); // a Friday
  await page.goto('/');
});

test('shows habit progress in Habits and only tasks in Tasks', async ({ page }) => {
  await add(page, 'Pay phone bill');
  await expect(page.locator('.overview')).toHaveText('Today0 of 1 done');
  await expect(page.locator('main')).not.toContainText(/habit|skincare/i);

  await openTab(page, 'Habits');
  const overview = page.locator('.overview');
  await expect(overview).toContainText('0 of 4 done'); // hair care is Wed and Sun
  await expect(overview).toContainText('None yet');
  await page.getByRole('checkbox', { name: 'Morning skincare' }).tap();
  await page.getByRole('checkbox', { name: 'My project' }).tap();
  await expect(page.getByText('1 of 3', { exact: true })).toBeVisible();
  await expect(overview).toContainText('2 of 4 done');
  await expect(overview).toContainText('1 of 1 kept');
  await expect(page.locator('main')).not.toContainText('Pay phone bill');
  await expect(page.getByRole('checkbox', { name: 'Hair care' })).toHaveCount(0);
  await expect(page.getByText('Not due today')).toBeVisible();
  await shot(page, 'habits-due');
  await checkLayout(page);

  await page.reload();
  await page.getByRole('button', { name: 'Work', exact: true }).tap();
  await openTab(page, 'Habits');
  await expect(page.getByText('No habits here yet. Use New habit to add one.')).toBeVisible();
});

test('builds a streak over days, shows a miss and lets it be corrected', async ({ page }) => {
  await openTab(page, 'Habits');
  const skincare = page.getByRole('checkbox', { name: 'Morning skincare' });
  await skincare.tap();
  await openTab(page, 'Tasks');
  await page.clock.fastForward('24:00:00');
  await expect(page.getByText('Sat 2 Jan')).toBeVisible();
  await page.clock.fastForward('24:00:00');
  await expect(page.getByText('Sun 3 Jan')).toBeVisible();
  await openTab(page, 'Habits');
  await expect(page.getByRole('checkbox', { name: 'Hair care' })).toBeVisible();
  await skincare.tap();
  await expect(page.getByLabel('1 day streak')).toBeVisible();
  await page.getByRole('button', { name: /^Morning skincare/ }).tap();
  await expect(page.getByText('2 of 3')).toBeVisible();
  await shot(page, 'habit-detail');
  await checkLayout(page);
  await page.getByRole('button', { name: 'Sat 2 Jan, missed' }).tap();
  await expect(page.getByText('3 of 3')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mon 4 Jan' })).toBeDisabled();
});

test('creates a habit with each schedule, then edits it', async ({ page }) => {
  await openTab(page, 'Habits');
  await page.getByRole('button', { name: 'New habit' }).tap();
  await expect(page.getByRole('button', { name: 'Save habit' })).toBeDisabled();
  await page.getByLabel('Name').fill('Gym');
  await page.getByRole('button', { name: 'Monthly' }).tap();
  await page.getByLabel('Day of the month').selectOption('31');
  await expect(page.getByText('Uses the last day in shorter months.')).toBeVisible();
  await page.getByRole('button', { name: 'Times a week' }).tap();
  await page.getByRole('button', { name: 'More' }).tap();
  await expect(page.getByText('4 times')).toBeVisible();
  await page.getByRole('button', { name: 'Specific days' }).tap();
  await page.getByRole('button', { name: 'Monday' }).tap();
  await page.getByRole('button', { name: 'coral' }).tap();
  await page.getByRole('button', { name: 'Change' }).tap();
  await checkLayout(page);
  await page.getByRole('button', { name: 'Dumbbell' }).tap();
  await page.getByRole('switch', { name: 'Reminder' }).tap();
  await expect
    .poll(() => page.locator('.switch span').evaluate((el) => getComputedStyle(el, '::after').transform))
    .toBe('matrix(1, 0, 0, 1, 20, 0)');
  await shot(page, 'habit-form');
  await checkLayout(page);
  await page.getByRole('button', { name: 'Save habit' }).tap();
  await expect(page.getByText('Mon and Fri')).toBeVisible();

  await page.getByRole('button', { name: /^Gym/ }).tap();
  await page.getByRole('button', { name: 'Edit habit' }).tap();
  await page.getByLabel('Name').fill('Gym class');
  await page.getByRole('button', { name: 'Daily' }).tap();
  await page.getByRole('button', { name: 'Save habit' }).tap();
  await expect(page.getByRole('heading', { name: 'Gym class' })).toBeVisible();
  await expect(page.getByText('Daily')).toBeVisible();
});

test('pauses, resumes and deletes with undo', async ({ page }) => {
  await openTab(page, 'Habits');
  await page.getByRole('button', { name: /^Review budget/ }).tap();
  await page.getByRole('button', { name: 'Pause' }).tap();
  await page.getByRole('button', { name: 'Habits', exact: true }).first().tap();
  await expect(page.getByText('4 active')).toBeVisible();
  await shot(page, 'habits');
  await checkLayout(page);
  await expect(page.getByRole('checkbox', { name: 'Review budget' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Review budget/ }).tap();
  await page.getByRole('button', { name: 'Resume' }).tap();
  await page.getByRole('button', { name: 'Delete', exact: true }).tap();
  await expect(page.getByText('4 active')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).tap();
  await expect(page.getByText('5 active')).toBeVisible();
});
