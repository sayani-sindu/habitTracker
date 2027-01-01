import { PASSWORD, USER } from './fakeServer';
import { expect, test } from './fixtures';
import { addTask, checkLayout } from './layout';

const SIZES = [
  { width: 360, height: 740 }, { width: 390, height: 844 }, { width: 768, height: 1024 },
  { width: 1024, height: 768 }, { width: 1440, height: 900 },
];

test.describe('signed out', () => {
  test.use({ loggedIn: false });

  for (const size of SIZES) {
    test(`home, login and register fit at ${size.width}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: 'reduce' }); // finished pictures only
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await checkLayout(page);
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: `test-results/shots/home-${size.width}.png`, fullPage: true });
      await page.goto('/login');
      await expect(page).toHaveURL('/login');
      await checkLayout(page);
      await page.screenshot({ path: `test-results/shots/login-${size.width}.png` });
      await page.getByRole('link', { name: 'Register' }).tap();
      await expect(page).toHaveURL('/register');
      await checkLayout(page);
      await page.screenshot({ path: `test-results/shots/register-${size.width}.png` });
      await page.goBack();
      await expect(page.getByText('Welcome back')).toBeVisible();
    });
  }

  for (const path of ['/features', '/how-it-works', '/install', '/help', '/about', '/privacy']) {
    test(`${path} fits every size`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      for (const size of SIZES) {
        await page.setViewportSize(size);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await checkLayout(page);
        if (size.width === 390 || size.width === 1440) {
          // Pictures load as they are scrolled to.
          await page.evaluate(() => document.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; }));
          await expect.poll(() => page.evaluate(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
          await page.screenshot({ path: `test-results/shots/site${path.replace('/', '-')}-${size.width}.png`, fullPage: true });
        }
      }
    });
  }

  test('the menus open, close and reach the right part of a page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Open menu' }).tap();
    await checkLayout(page);
    await expect(page.locator('.menu-panel').getByRole('link', { name: 'Log in' })).toBeVisible();
    await page.screenshot({ path: 'test-results/shots/menu-phone.png' });
    await page.locator('.menu-panel').getByRole('link', { name: /^Calendar/ }).tap();
    await expect(page).toHaveURL('/features#calendar');
    await expect(page.getByRole('heading', { name: 'Your month at a glance' })).toBeInViewport();
    await expect(page.locator('.menu-panel')).toHaveCount(0);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Features' }).tap();
    await page.screenshot({ path: 'test-results/shots/menu-computer.png' });
    await page.keyboard.press('Escape');
    await expect(page.locator('.menu-panel')).toHaveCount(0);
    await page.getByLabel('Website').getByRole('link', { name: 'Help' }).tap();
    await expect(page).toHaveTitle('Help | Daybook');
    await page.getByText('Does Daybook cost anything?').tap();
    await expect(page.getByText('no card to enter')).toBeVisible();
  });

  test('recordings play on screen and can be paused', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 }); // on screen as soon as the page opens
    await page.goto('/');
    const clip = page.locator('.hero-clip');
    await expect.poll(() => clip.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.3);
    await clip.getByRole('button', { name: 'Pause video' }).tap();
    await expect(clip.getByRole('button', { name: 'Play video' })).toBeVisible();
  });

  test('the home page can be tried without an account', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Try adding a task').fill('Water the plants');
    await page.getByLabel('Try adding a task').press('Enter');
    const added = page.getByRole('checkbox', { name: 'Water the plants' });
    await added.tap();
    await expect(added).toBeChecked();
    await page.getByRole('button', { name: 'Work', exact: true }).tap();
    await expect(added).toHaveCount(0);
    await expect(page.getByRole('checkbox', { name: 'Send the invoice' })).toBeVisible();
    await checkLayout(page);
    await page.screenshot({ path: 'test-results/shots/home-work.png' });
  });

  test('registers and opens the app', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Email').fill(USER.email);
    await page.getByLabel('Password', { exact: true }).fill('short');
    await page.getByRole('button', { name: 'Create account' }).tap();
    await expect(page).toHaveURL('/register'); // too short
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).tap();
    await expect(page.getByRole('button', { name: 'New task' })).toBeVisible();
    await expect(page).toHaveURL('/');
  });

  test('explains when an email must be confirmed, or accounts are closed', async ({ page, server }) => {
    server.signUp = 'confirm';
    await page.goto('/register');
    await page.getByLabel('Email').fill(USER.email);
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.getByRole('button', { name: 'Create account' }).tap();
    await expect(page.getByRole('status')).toContainText(`Check ${USER.email}`);
    server.signUp = 'closed';
    await page.getByRole('button', { name: 'Create account' }).tap();
    await expect(page.getByRole('alert')).toHaveText('New accounts are closed at the moment.');
  });

  test('returns from the confirmation email', async ({ page }) => {
    await page.goto('/login#access_token=x&type=signup');
    await expect(page.getByText('Email confirmed. Log in to start.')).toBeVisible();
    await page.goto('/nowhere');
    await expect(page).toHaveURL('/');
  });
});

test('someone logged in can still read the website', async ({ page }) => {
  await page.goto('/home');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Write it down before you forget it');
  await page.getByLabel('Account').getByRole('link', { name: 'Open Daybook' }).tap();
  await expect(page.getByRole('button', { name: 'New task' })).toBeVisible();
});

for (const size of SIZES) {
  test(`the app fills the screen at ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/login'); // already logged in, so this opens the app
    await expect(page).toHaveURL('/');
    const menu = page.getByLabel('Main');
    const open = (name: string) => menu.getByRole('button', { name }).tap();
    for (const title of ['Pay phone bill', 'Buy groceries']) await addTask(page, title);
    await page.getByRole('checkbox', { name: 'Pay phone bill' }).tap();
    await expect(page.getByText('1 of 2 done')).toBeVisible();
    const shot = (name: string) => page.screenshot({ path: `test-results/shots/${name}-${size.width}.png` });

    const frame = (await page.locator('.app').boundingBox())!;
    expect([frame.width, frame.height]).toEqual([size.width, size.height]);
    const box = (await menu.boundingBox())!;
    if (size.width >= 768) expect(box).toMatchObject({ x: 0, y: 0, height: size.height });
    else expect(box.y + box.height).toBe(size.height);

    await checkLayout(page);
    await shot('today');
    await page.getByRole('button', { name: 'Edit Buy groceries' }).tap();
    await checkLayout(page);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'New task' }).tap();
    await checkLayout(page);
    await shot('new-task');
    await page.keyboard.press('Escape');
    await open('Habits');
    await page.getByRole('checkbox', { name: 'Night skincare' }).tap();
    await checkLayout(page);
    await shot('habits');
    await page.getByRole('button', { name: /^Night skincare/ }).tap();
    await checkLayout(page);
    await shot('habit');
    await page.getByRole('button', { name: 'Edit habit' }).tap();
    await checkLayout(page);
    await shot('form');
    await page.getByRole('button', { name: 'Cancel' }).tap();
    await page.getByRole('button', { name: 'Habits', exact: true }).first().tap();
    await open('Calendar');
    await checkLayout(page);
    await shot('calendar');
    await open('Settings');
    await checkLayout(page);
    await shot('settings');
  });
}
