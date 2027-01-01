import { expect, type Page } from '@playwright/test';
import { PASSWORD, USER } from './fakeServer';

/** Nothing runs off the screen, tap targets are big enough and inputs do not trigger iOS zoom. */
export async function checkLayout(page: Page) {
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways');
    for (const el of document.querySelectorAll<HTMLElement>('button, input, select, textarea, a')) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const name = el.getAttribute('aria-label') || el.textContent || el.tagName;
      if (r.height < 43.9) out.push(`${name}: ${r.height}px tall`);
      if (r.width < 39.9) out.push(`${name}: ${r.width}px wide`);
      if (r.left < 0 || r.right > innerWidth) out.push(`${name}: off screen`);
      if (el.matches('input, select, textarea') && parseFloat(getComputedStyle(el).fontSize) < 16) out.push(`${name}: small text`);
    }
    return out;
  });
  expect(bad).toEqual([]);
}

/** Opens the New task panel, types a name and saves it for the day already chosen. */
export async function addTask(page: Page, title: string) {
  await page.getByRole('button', { name: 'New task' }).tap();
  await page.getByLabel('Task', { exact: true }).fill(title);
  await page.getByLabel('Task', { exact: true }).press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

export const openTab = (page: Page, name: 'Tasks' | 'Habits' | 'Calendar' | 'Settings') =>
  page.getByLabel('Main').getByRole('button', { name }).tap();

/** Fills in the login or register form and sends it. */
export async function fillLogin(page: Page, button: 'Log in' | 'Create account' = 'Log in', password = PASSWORD) {
  await page.getByLabel('Email').fill(USER.email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: button }).tap();
}
