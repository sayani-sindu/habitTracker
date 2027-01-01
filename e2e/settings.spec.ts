import { expect, test, type Page } from './fixtures';
import { readFile } from 'node:fs/promises';
import { checkLayout } from './layout';

async function add(page: Page, title: string) {
  await page.getByLabel('New task').fill(title);
  await page.getByLabel('New task').press('Enter');
}
const choose = (page: Page, contents: string) =>
  page.getByLabel('Backup file').setInputFiles({
    name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(contents),
  });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-01T09:00:00+05:30') });
});

test('exports, imports after a confirmation, and undoes the import', async ({ page }) => {
  await page.addInitScript(() => { navigator.canShare = () => false; });
  await page.goto('/');
  await add(page, 'Buy groceries');
  await page.getByRole('button', { name: 'Settings' }).tap();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /^Export backup/ }).tap(),
  ]);
  expect(download.suggestedFilename()).toBe('daybook-backup-2027-01-01.json');
  const json = await readFile(await download.path(), 'utf8');
  await expect(page.getByText('Last exported Fri 1 Jan')).toBeVisible();

  await page.getByRole('button', { name: 'Back', exact: true }).tap();
  await add(page, 'Added later');
  await page.getByRole('button', { name: 'Settings' }).tap();

  await choose(page, 'not a backup');
  await expect(page.getByRole('alert')).toHaveText('This file is not a Daybook backup.');

  await choose(page, json);
  await expect(page.getByText(/has 1 task, 5 habits and 0 notes/)).toBeVisible();
  await checkLayout(page);
  await page.screenshot({ path: 'test-results/shots/import.png' });
  await page.getByRole('button', { name: 'Cancel' }).tap();
  await expect(page.getByText('Undo last import')).toHaveCount(0);

  await choose(page, json);
  await page.getByRole('button', { name: 'Replace everything' }).tap();
  await expect(page.getByText('Backup imported')).toBeVisible();
  await page.screenshot({ path: 'test-results/shots/settings.png' });
  await checkLayout(page);
  await page.getByRole('button', { name: 'Back', exact: true }).tap();
  await expect(page.getByText('Buy groceries')).toBeVisible();
  await expect(page.getByText('Added later')).toHaveCount(0);

  await page.getByRole('button', { name: 'Settings' }).tap();
  await page.getByRole('button', { name: /^Undo last import/ }).tap();
  await page.getByRole('button', { name: 'Undo import' }).tap();
  await page.getByRole('button', { name: 'Back', exact: true }).tap();
  await expect(page.getByText('Added later')).toBeVisible();
});

test('uses the share sheet on a phone, and a cancel is not counted as a backup', async ({ page }) => {
  await page.addInitScript(() => {
    let calls = 0;
    navigator.canShare = () => true;
    navigator.share = async (data) => {
      if (calls++ === 0) throw new DOMException('cancelled', 'AbortError');
      document.title = data!.files![0]!.name;
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).tap();
  const button = page.getByRole('button', { name: /^Export backup/ });
  await button.tap();
  await expect(page.getByText('Not exported yet')).toBeVisible();
  await button.tap();
  await expect(page.getByText('Backup exported')).toBeVisible();
  await expect(page).toHaveTitle('daybook-backup-2027-01-01.json');
});
