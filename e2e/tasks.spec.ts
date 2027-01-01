import { expect, test, type Page } from '@playwright/test';

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/shots/${name}.png` });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-01T09:00:00+05:30') });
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
  await expect(page.getByText('Fri 1 Jan, 1 of 2 done')).toBeVisible();
  await page.reload();
  await expect(box).toBeChecked();
  await shot(page, 'today');
  await box.tap();
  await expect(page.getByText('0 of 2 done')).toBeVisible();
});

test('keeps spaces apart and reopens the last one', async ({ page }) => {
  await add(page, 'Personal thing');
  await page.getByRole('button', { name: 'Work', exact: true }).tap();
  await expect(page.getByText('Personal thing')).toHaveCount(0);
  await add(page, 'Work thing');
  await page.reload();
  await expect(page.getByText('Work thing')).toBeVisible();
  await expect(page.getByText('Personal thing')).toHaveCount(0);
});

test('tomorrow becomes today at midnight, then a leftover that can be moved or dropped', async ({ page }) => {
  await page.getByRole('button', { name: 'Work', exact: true }).tap();
  await page.getByLabel('Add to').getByRole('button', { name: 'Tomorrow' }).tap();
  await add(page, 'Send report to manager');
  await add(page, 'Update tracker');
  await expect(page.getByText('Added to Tomorrow')).toBeVisible();
  await expect(page.getByText('Update tracker')).toHaveCount(0);

  await page.clock.fastForward('15:01:00');
  await expect(page.getByText('Sat 2 Jan, 0 of 2 done')).toBeVisible();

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
  const check = async () => {
    const bad = await page.evaluate(() => {
      const out: string[] = [];
      if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways');
      for (const el of document.querySelectorAll<HTMLElement>('button, input')) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const name = el.getAttribute('aria-label') || el.textContent || el.tagName;
        if (r.height < 43.9) out.push(`${name}: ${r.height}px tall`);
        if (r.width < 39.9) out.push(`${name}: ${r.width}px wide`);
        if (r.left < 0 || r.right > innerWidth) out.push(`${name}: off screen`);
        if (el.tagName === 'INPUT' && parseFloat(getComputedStyle(el).fontSize) < 16) out.push(`${name}: small text`);
      }
      return out;
    });
    expect(bad).toEqual([]);
  };
  await check();
  await page.getByRole('button', { name: /^Edit A very long/ }).tap();
  await check();
});
