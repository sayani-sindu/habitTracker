import { devices } from '@playwright/test';
import { PASSWORD, USER } from './fakeServer';
import { expect, test, type Page } from './fixtures';
import { checkLayout } from './layout';

async function add(page: Page, title: string) {
  await page.getByLabel('New task').fill(title);
  await page.getByLabel('New task').press('Enter');
}
const status = (page: Page, name: string) => page.getByRole('img', { name, exact: true });
const openHabits = (page: Page) => page.getByLabel('Main').getByRole('button', { name: 'Habits' }).tap();
const show = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test.describe('login', () => {
  test.use({ loggedIn: false });

  test('shows an error, keeps the email, then stays logged in', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(USER.email);
    await page.getByLabel('Password', { exact: true }).fill('wrong');
    await page.getByRole('button', { name: 'Log in' }).tap();
    await expect(page.getByRole('alert')).toHaveText('Email or password is wrong. Try again.');
    await expect(page.getByLabel('Email')).toHaveValue(USER.email);
    await checkLayout(page);
    await page.screenshot({ path: 'test-results/shots/login.png' });
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Log in' }).tap();
    await expect(page.getByRole('button', { name: /^Habits \d/ })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: /^Habits \d/ })).toBeVisible();
  });
});

test('works offline, then sends the changes', async ({ page, context, server }) => {
  await page.goto('/');
  await expect(status(page, 'Synced')).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText('Offline. Changes will sync later.')).toBeVisible();
  await add(page, 'Call mom');
  await expect(page.getByText('Call mom')).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/offline.png' });
  await checkLayout(page);
  expect(server.rows('tasks')).toHaveLength(0);

  await context.setOffline(false);
  await expect.poll(() => server.rows('tasks').map((t) => t.title)).toEqual(['Call mom']);
  await expect(status(page, 'Synced')).toBeVisible();
});

test('opens without a connection, and says when it cannot sync', async ({ page, server }) => {
  await page.goto('/');
  await add(page, 'Call mom');
  await expect.poll(() => server.rows('tasks').length).toBe(1);
  server.up = false;
  await page.reload();
  await expect(page.getByText('Call mom')).toBeVisible();
  await expect(status(page, 'Not synced')).toBeVisible();
});

test('two devices share tasks, habits and notes', async ({ page, browser, server }) => {
  await page.goto('/');
  await add(page, 'Call mom');
  await openHabits(page);
  await page.getByRole('checkbox', { name: 'Morning skincare' }).tap();
  await expect.poll(() => server.rows('habit_logs').length).toBe(1);

  const second = await browser.newContext({ ...devices['iPhone 14'], baseURL: 'http://localhost:4317', serviceWorkers: 'block' });
  await server.attach(second);
  const other = await second.newPage();
  await other.goto('/');
  await expect(other.getByText('Call mom')).toBeVisible();
  await openHabits(other);
  await expect(other.getByRole('checkbox', { name: 'Morning skincare' })).toBeChecked();
  await expect(other.getByRole('checkbox', { name: 'Morning skincare' })).toHaveCount(1); // no double samples

  await other.getByLabel('Main').getByRole('button', { name: 'Today' }).tap();
  await other.getByRole('checkbox', { name: 'Call mom' }).tap();
  await expect.poll(() => server.rows('tasks')[0]!.done_on).not.toBeNull();
  await page.getByLabel('Main').getByRole('button', { name: 'Today' }).tap();
  await show(page);
  await expect(page.getByRole('checkbox', { name: 'Call mom' })).toBeChecked();
  await second.close();
});

test('logs out, clears the device and warns about unsent changes', async ({ page, server }) => {
  await page.goto('/');
  await add(page, 'Call mom');
  await expect.poll(() => server.rows('tasks').length).toBe(1);
  server.up = false;
  await add(page, 'Not sent');
  await page.getByRole('button', { name: 'Settings' }).tap();
  await expect(page.getByText(USER.email)).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).tap();
  await expect(page.getByText('Some changes have not synced.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).tap();

  server.up = true;
  await page.getByRole('button', { name: /^Sync/ }).tap();
  await expect(page.getByText('Last synced just now')).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/settings.png' });
  await checkLayout(page);
  await page.getByRole('button', { name: 'Log out' }).tap();
  await expect(page.getByText('Welcome back')).toBeVisible();

  await page.reload();
  await page.getByLabel('Email').fill(USER.email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).tap();
  await expect(page.getByText('Not sent')).toBeVisible();
  await expect(page.getByText('Call mom')).toBeVisible();
});

test('asks to log in again when the session ends, and keeps unsent changes', async ({ page, server }) => {
  await page.goto('/');
  await expect(status(page, 'Synced')).toBeVisible();
  server.sessionRevoked = true;
  await page.evaluate(() => {
    const auth = JSON.parse(localStorage.getItem('daybook:auth')!);
    localStorage.setItem('daybook:auth', JSON.stringify({ ...auth, expires_at: 1 }));
  });
  await add(page, 'Call mom');
  await expect(page.getByText('Welcome back')).toBeVisible();
  server.sessionRevoked = false;
  await page.getByLabel('Email').fill(USER.email);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).tap();
  await expect(page.getByText('Call mom')).toBeVisible();
  await expect.poll(() => server.rows('tasks').length).toBe(1);
});
