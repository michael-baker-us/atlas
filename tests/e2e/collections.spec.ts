import { randomUUID } from 'node:crypto';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { JournalBackup, Preference, Visit } from '../../src/domain/journal';

const lisbon = 'city-1159151273';
const porto = 'city-1159146429';
const now = '2026-12-16T00:00:00.000Z';
const visit = (placeId: string, date: Visit['date'], memory = ''): Visit => ({
  id: randomUUID(), placeId, date, memory, createdAt: now, updatedAt: now,
});
const wish = (placeId: string, choice: Preference['wish'], note = ''): Preference => ({
  placeId, wish: choice, note, savedAt: choice ? now : null,
});

function fixture(): JournalBackup {
  return {
    format: 'atlas-journal', schemaVersion: 1, catalogueVersion: 'v1', exportedAt: now,
    visits: [
      visit(lisbon, { precision: 'day', value: '2021-06-12' }, 'A day near the Tagus'),
      visit(lisbon, null, 'Undated tram ride'),
      visit(porto, { precision: 'year', value: '2021' }),
      visit('prt', { precision: 'year', value: '2022' }),
      visit('grl', null),
    ],
    preferences: [
      wish(lisbon, 'dream', 'Return for the waterfront'),
      wish('jpn', 'want', 'See Kyoto'),
      wish('grl', 'dream'),
      wish(porto, null, 'Kept as a note only'),
    ],
  };
}

async function restore(page: Page, data: JournalBackup) {
  await page.getByRole('button', { name: 'Journal backups' }).click();
  const dialog = page.getByRole('dialog', { name: 'Journal backups' });
  await expect(dialog.getByRole('button', { name: 'Choose backup file' })).toBeEnabled();
  await dialog.getByLabel('Atlas backup file').setInputFiles({
    name: 'collections-fixture.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  });
  await dialog.getByRole('button', { name: 'Replace journal' }).click();
  await expect(dialog.getByRole('status')).toHaveText('Journal restored on this device.');
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
}

async function switchView(page: Page, label: string) {
  await page.getByRole('navigation', { name: 'Atlas views' }).getByRole('button', { name: label, exact: true }).click();
}

test('after restore, revisits and territories count correctly, and removal keeps city-derived coverage', async ({ page }) => {
  await page.goto('/atlas/');
  await restore(page, fixture());
  await switchView(page, 'My Travels');
  const summary = page.getByRole('region', { name: 'Travel summary' });
  await expect(summary).toContainText('1 of 195');
  await expect(summary).toContainText('2Cities');
  await expect(summary).toContainText('1Other places');
  await expect(page.getByRole('heading', { name: 'Undated' })).toBeVisible();
  await expect(page.getByText('Undated tram ride')).toBeVisible();
  await page.getByLabel('Visit date').selectOption('dated');
  await expect(page.getByRole('heading', { name: 'Undated' })).toHaveCount(0);
  await page.getByRole('button', { name: /Portugal.*2022/ }).click();
  const panel = page.getByRole('region', { name: 'Portugal' });
  await panel.getByRole('button', { name: /Open travel journal/ }).click();
  const editor = page.getByRole('dialog', { name: /Travel journal.*Portugal/ });
  await editor.getByRole('button', { name: 'Remove visit' }).click();
  await editor.getByRole('button', { name: 'Confirm removal' }).click();
  await expect(editor.getByRole('heading', { name: '2022' })).toHaveCount(0);
  await editor.getByRole('button', { name: 'Close dialog' }).click();
  await expect(panel.getByRole('heading', { name: 'Country counted through city visits' })).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Lisbon', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'My Travels' })).toBeFocused();
  await expect(page.getByLabel('Visit date')).toHaveValue('dated');
  await expect(summary).toContainText('1 of 195');
  await summary.getByRole('button', { name: /Countries/ }).click();
  await expect(summary.getByRole('button', { name: /Portugal.*Via.*Lisbon.*Porto/ })).toBeVisible();
  await page.getByLabel('Include unexplored countries').check();
  await page.getByLabel('Continent').selectOption('Oceania');
  await expect(summary.getByRole('button', { name: 'Fiji Unexplored' })).toBeVisible();
  await summary.getByRole('button', { name: /Other places/ }).click();
  await expect(summary.getByRole('button', { name: /Greenland/ })).toBeVisible();
});

test('Bucket List orders dreams first, filters places and frames a scope without promoting city wishes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/atlas/');
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  await restore(page, fixture());
  await switchView(page, 'Bucket List');
  await expect(page.getByRole('heading', { name: /Dream|Want to visit/ }).first()).toHaveText('Dream');
  await expect(page.getByRole('article').filter({ hasText: 'Lisbon' }).getByText('Saved for a return')).toBeVisible();
  await expect(page.getByText('Return for the waterfront')).toBeVisible();
  await expect(page.getByRole('button', { name: /Portugal Europe/ })).toHaveCount(0);
  await page.getByLabel('Place type').selectOption('city');
  await page.getByRole('button', { name: 'Show on map' }).click();
  await expect(page.getByRole('status').filter({ hasText: '1 place on the map' })).toBeVisible();
  await page.getByRole('button', { name: /Lisbon Lisboa, Portugal/ }).click();
  await expect(page.getByRole('heading', { name: 'Lisbon' })).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel('Place type')).toHaveValue('city');
  await expect(page.getByRole('status').filter({ hasText: '1 place on the map' })).toBeVisible();
  const { camera } = await page.evaluate(() => history.state);
  expect(camera.zoom).toBeGreaterThan(5);
  const width = page.viewportSize()!.width;
  const markerX = width / 2 + (-9.14681 - camera.center[0]) / 360 * 512 * 2 ** camera.zoom;
  const panel = await page.getByRole('region', { name: 'Bucket List' }).boundingBox();
  expect(markerX).toBeGreaterThan(60);
  expect(markerX).toBeLessThan(panel!.x - 20);
  await page.getByRole('button', { name: 'Show all marks' }).click();
  await page.getByLabel('Wish', { exact: true }).selectOption('want');
  await expect(page.getByText('No wishes match these filters.')).toBeVisible();
  await page.getByLabel('Place type').selectOption('country');
  await expect(page.getByRole('button', { name: /Japan Asia/ })).toBeVisible();
});

test('a fresh journal has useful empty views and catalogue search on a narrow device without WebGL', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ isMobile: true, hasTouch: true, viewport: { width: 320, height: 750 } });
  try {
    const page = await context.newPage();
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
        return type.startsWith('webgl') ? null : Reflect.apply(original, this, [type, ...args]);
      } as typeof original;
    });
    await page.goto(`${baseURL}/atlas/#/travels`);
    await expect(page.getByRole('heading', { name: 'No visits yet' })).toBeVisible();
    await page.getByRole('navigation', { name: 'Atlas views' }).getByRole('button', { name: 'Bucket List' }).tap();
    await expect(page.getByRole('heading', { name: 'No saved places yet' })).toBeVisible();
    await expect(page.getByRole('combobox')).toBeVisible();
    const contents = page.getByTestId('collection-scroll');
    expect(await contents.evaluate(el => el.scrollWidth)).toBe(await contents.evaluate(el => el.clientWidth));
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  } finally {
    await context.close();
  }
});

test('after deleting the last visit, the checklist count returns to zero', async ({ page }) => {
  await page.goto('/atlas/#/travels');
  await restore(page, { ...fixture(), visits: [visit('prt', null)], preferences: [] });
  await page.getByRole('button', { name: /Portugal.*Date unknown/ }).click();
  await page.getByRole('button', { name: /Open travel journal/ }).click();
  const dialog = page.getByRole('dialog', { name: /Travel journal.*Portugal/ });
  await dialog.getByRole('button', { name: 'Remove visit' }).click();
  await dialog.getByRole('button', { name: 'Confirm removal' }).click();
  await expect(dialog.getByRole('heading', { name: 'Date unknown' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close dialog' }).click();
  await page.goBack();
  await expect(page.getByRole('region', { name: 'Travel summary' })).toContainText('0 of 195');
  await expect(page.getByRole('heading', { name: 'No visits yet' })).toBeVisible();
});

test('a filtered mobile map keeps its controls and can expand the list again', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    isMobile: true, hasTouch: true, viewport: { width: 360, height: 800 }, reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}/atlas/#/bucket-list`);
    await restore(page, fixture());
    await page.getByLabel('Place type').selectOption('city');
    await page.getByRole('button', { name: 'Show on map' }).tap();
    const contents = page.getByTestId('collection-scroll');
    await expect(contents).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Bucket List' })).toBeFocused();
    await page.getByRole('button', { name: 'Map layers' }).tap();
    await expect(page.getByRole('checkbox', { name: 'My travel marks' })).toBeChecked();
    await page.getByRole('button', { name: 'Map layers' }).tap();
    await page.getByRole('button', { name: 'Show list' }).tap();
    await expect(page.getByLabel('Place type')).toHaveValue('city');
    await expect(page.getByRole('button', { name: /Lisbon Lisboa/ })).toBeVisible();
  } finally {
    await context.close();
  }
});
