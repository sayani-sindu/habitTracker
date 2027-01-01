import { expect, test, type Page } from './fixtures';
import { checkLayout, openTab } from './layout';

/** Test browsers cannot receive real notifications, so this stands in for the phone's part. */
const fakePhone = (page: Page, answer: 'granted' | 'denied') =>
  page.addInitScript((reply) => {
    let current: object | null = null;
    const subscription = {
      endpoint: 'https://web.push.apple.com/device',
      toJSON: () => ({ endpoint: 'https://web.push.apple.com/device', keys: { p256dh: 'p', auth: 'a' } }),
      unsubscribe: async () => { current = null; return true; },
    };
    const pushManager = {
      getSubscription: async () => current,
      subscribe: async () => (current = subscription),
    };
    const fake = { permission: 'default', requestPermission: async () => (fake.permission = reply) };
    Object.defineProperty(window, 'Notification', { value: fake });
    Object.defineProperty(window, 'PushManager', { value: class {} });
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { getRegistration: async () => ({ pushManager }), register: async () => ({}), addEventListener: () => undefined },
    });
  }, answer);

test('turns notifications on, sends a test, and forgets the device on log out', async ({ page, server }) => {
  await fakePhone(page, 'granted');
  await page.goto('/');
  await openTab(page, 'Settings');
  const toggle = page.getByRole('switch', { name: /^Notifications/ });
  await expect(toggle).not.toBeChecked();
  await toggle.tap();
  await expect(toggle).toBeChecked();
  expect(server.devices).toMatchObject([
    { endpoint: 'https://web.push.apple.com/device', p256dh: 'p', auth: 'a', time_zone: 'Asia/Kolkata' },
  ]);
  await page.getByRole('button', { name: /^Send a test/ }).tap();
  await expect(page.getByText('Sent. It should arrive in a few seconds.')).toBeVisible();
  await checkLayout(page);
  await page.screenshot({ path: 'test-results/shots/notifications.png' });
  await toggle.tap();
  await expect(toggle).not.toBeChecked();
  expect(server.devices).toEqual([]);

  await toggle.tap();
  await expect(toggle).toBeChecked();
  await page.getByRole('button', { name: 'Log out' }).tap();
  await expect(page.getByText('Welcome back')).toBeVisible();
  expect(server.devices).toEqual([]);
});

test('explains a refusal, and a connection problem', async ({ page, server }) => {
  await fakePhone(page, 'granted');
  await page.goto('/');
  await openTab(page, 'Settings');
  server.up = false;
  await page.getByRole('switch', { name: /^Notifications/ }).tap();
  await expect(page.getByRole('alert')).toHaveText('Could not change notifications. Try again.');
  await expect(page.getByRole('switch', { name: /^Notifications/ })).not.toBeChecked();
});

test('says how to allow notifications after they were refused', async ({ page }) => {
  await fakePhone(page, 'denied');
  await page.goto('/');
  await openTab(page, 'Settings');
  await page.getByRole('switch', { name: /^Notifications/ }).tap();
  await expect(page.getByText('Blocked. Allow Daybook in this device’s notification settings.')).toBeVisible();
});

test('asks an iPhone in Safari to add Daybook to the Home Screen first', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' });
    delete (window as { PushManager?: unknown }).PushManager;
  });
  await page.goto('/');
  await openTab(page, 'Settings');
  await expect(page.getByText(/tap Share, then Add to Home Screen/)).toBeVisible();
  await checkLayout(page);
});
