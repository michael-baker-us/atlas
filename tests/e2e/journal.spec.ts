import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

async function openJournal(page: Page) {
  await page.getByRole('button', { name: 'Open travel journal' }).click();
  const dialog = page.getByRole('dialog', { name: /Travel journal/ });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function wish(dialog: Locator, label: string) {
  await dialog.getByRole('button', { name: label, exact: true }).click();
  await expect(dialog.getByRole('status')).toHaveText('Saved on this device.');
}

async function downloadJournal(page: Page, dialog: Locator) {
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download backup', exact: true }).click();
  const file = await download;
  const path = await file.path();
  return readFile(path);
}

test('a saved destination becomes visited, preserves its note, supports Undo and can be saved for a return', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url() + (request.postData() ?? '')));
  await page.goto('/atlas/#/place/prt');
  const dialog = await openJournal(page);
  await dialog.getByLabel('Private place note').fill('Private note 269 Atlas');
  await wish(dialog, 'Want to visit');
  await expect(dialog.getByRole('button', { name: 'Want to visit' })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Mark visited' }).click();
  await dialog.getByLabel('Visit memory').fill('Private memory 420 Atlas');
  await dialog.getByRole('button', { name: 'Save visit' }).click();
  await expect(dialog.getByRole('heading', { name: 'Date unknown' })).toBeVisible();
  await expect(dialog.getByLabel('Private place note')).toHaveValue('Private note 269 Atlas');
  await expect(dialog.getByRole('button', { name: 'Want to return' })).toHaveAttribute('aria-pressed', 'false');
  await dialog.getByRole('button', { name: 'Undo' }).click();
  await expect(dialog.getByRole('heading', { name: 'Date unknown' })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Want to visit' })).toHaveAttribute('aria-pressed', 'true');

  await dialog.getByRole('button', { name: 'Mark visited' }).click();
  await dialog.getByLabel('Date precision').selectOption('year');
  await dialog.getByLabel('Visit year').fill('2024');
  await dialog.getByRole('button', { name: 'Save visit' }).click();
  await expect(dialog.getByRole('heading', { name: '2024' })).toBeVisible();
  await wish(dialog, 'Want to return');
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('button', { name: 'Open travel journal' })).toContainText('Visited · Want to return');

  await page.reload();
  const afterReload = await openJournal(page);
  await expect(afterReload.getByRole('heading', { name: '2024' })).toBeVisible();
  await expect(afterReload.getByLabel('Private place note')).toHaveValue('Private note 269 Atlas');
  await expect(afterReload.getByRole('button', { name: 'Want to return' })).toHaveAttribute('aria-pressed', 'true');
  await afterReload.getByRole('button', { name: 'Remove visit' }).click();
  await expect(afterReload.getByRole('heading', { name: '2024' })).toBeVisible();
  await afterReload.getByRole('button', { name: 'Confirm removal' }).click();
  await expect(afterReload.getByRole('heading', { name: '2024' })).toHaveCount(0);
  await expect(afterReload.getByRole('button', { name: 'Want to visit' })).toHaveAttribute('aria-pressed', 'true');

  expect(requests.some((request) => request.includes('Private') || request.includes('private%20'))).toBe(false);
});

test('a downloaded backup restores in a fresh profile after an explicit preview', async ({ page, browser, baseURL }) => {
  await page.goto('/atlas/#/place/fji');
  const dialog = await openJournal(page);
  await dialog.getByLabel('Private place note').fill('Fiji journal fixture');
  await wish(dialog, 'Dream');
  await dialog.getByRole('button', { name: 'Mark visited' }).click();
  await dialog.getByLabel('Date precision').selectOption('day');
  await dialog.getByLabel('Visit day').fill('2024-02-29');
  await dialog.getByLabel('Visit memory').fill('A memory from the islands');
  await dialog.getByLabel('Keep my existing wish').check();
  await dialog.getByRole('button', { name: 'Save visit' }).click();
  await expect(dialog.getByText('A memory from the islands')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Journal backups' }).click();
  const bytes = await downloadJournal(page, page.getByRole('dialog', { name: 'Journal backups' }));
  const expected = JSON.parse(bytes.toString());

  const fresh = await browser.newContext();
  try {
    const other = await fresh.newPage();
    await other.goto(`${baseURL}/atlas/#/place/fji`);
    const local = await openJournal(other);
    await local.getByLabel('Private place note').fill('Earlier note on the other device');
    await wish(local, 'Want to visit');
    await local.getByRole('button', { name: 'Close dialog' }).click();
    await other.getByRole('button', { name: 'Journal backups' }).click();
    const backup = other.getByRole('dialog', { name: 'Journal backups' });
    const file = backup.getByLabel('Atlas backup file');
    await file.setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{') });
    await expect(backup.getByRole('alert')).toContainText('valid JSON');
    await expect(backup.getByRole('button', { name: 'Replace journal' })).toHaveCount(0);
    await file.setInputFiles({ name: 'atlas.json', mimeType: 'application/json', buffer: bytes });
    await expect(backup.getByRole('heading', { name: 'Restore preview' })).toBeFocused();
    await expect(backup).toContainText('0 visits · 1 place record');
    await expect(backup).toContainText('1 visit · 1 place record');
    await backup.getByRole('button', { name: 'Replace journal' }).click();
    await expect(backup.getByRole('status')).toHaveText('Journal restored on this device.');
    const restored = JSON.parse((await downloadJournal(other, backup)).toString());
    expect(restored.visits).toEqual(expected.visits);
    expect(restored.preferences).toEqual(expected.preferences);
    await backup.getByRole('button', { name: 'Close dialog' }).click();
    await expect(other.getByRole('button', { name: 'Open travel journal' })).toContainText('Visited · Dream return');
  } finally {
    await fresh.close();
  }
});

test('a quota failure keeps the note draft and allows a successful retry', async ({ page }) => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    let failOnce = true;
    IDBObjectStore.prototype.put = function(this: IDBObjectStore, ...args: Parameters<typeof put>) {
      if (this.name === 'metadata' && failOnce) {
        failOnce = false;
        throw new DOMException('Test quota failure', 'QuotaExceededError');
      }
      return put.apply(this, args);
    };
  });
  await page.goto('/atlas/#/place/prt');
  const dialog = await openJournal(page);
  await dialog.getByLabel('Private place note').fill('Draft stays here');
  await dialog.getByRole('button', { name: 'Save note' }).click();
  await expect(dialog.getByRole('alert')).toContainText('out of space');
  await expect(dialog.getByLabel('Private place note')).toHaveValue('Draft stays here');
  await expect(dialog.getByText('Saved on this device.')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Save note' }).click();
  await expect(dialog.getByRole('status')).toHaveText('Saved on this device.');
});

test('exploration remains available when browser storage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => { throw new DOMException('Blocked storage', 'SecurityError'); };
  });
  await page.goto('/atlas/#/place/prt');
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  const dialog = await openJournal(page);
  await expect(dialog.getByRole('alert')).toContainText('Browser storage is unavailable.');
  await expect(dialog.getByRole('button', { name: 'Mark visited' })).toBeDisabled();
  await dialog.getByLabel('Private place note').fill('Can still copy a draft');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Portugal', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open travel journal' })).toBeFocused();
});

test('the visited color and return symbol can be hidden and restored on the map', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/atlas/#/place/prt');
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  const dialog = await openJournal(page);
  await wish(dialog, 'Dream');
  await dialog.getByRole('button', { name: 'Mark visited' }).click();
  await dialog.getByLabel('Keep my existing wish').check();
  await dialog.getByRole('button', { name: 'Save visit' }).click();
  await expect(dialog.getByRole('heading', { name: 'Date unknown' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('button', { name: /Open travel journal.*Visited.*Dream return/ })).toBeVisible();

  const mapSample = async () => (await page.screenshot({
    clip: { x: 462, y: 419, width: 72, height: 84 }, animations: 'disabled',
  })).toString('base64');
  await page.getByRole('button', { name: 'Map layers' }).click();
  const marks = page.getByRole('checkbox', { name: 'My travel marks' });
  await marks.uncheck();
  const hidden = await mapSample();
  await marks.check();
  await expect.poll(mapSample).not.toEqual(hidden);
  await marks.uncheck();
  await expect.poll(mapSample).toEqual(hidden);
});
