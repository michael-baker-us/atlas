import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('a fresh profile can explore, save, revisit and restore using local assets @hosted', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const restored = await browser.newContext();
  try {
    const site = new URL('/atlas/', baseURL).href;
    const external: string[] = [];
    for (const profile of [context, restored]) {
      await profile.route(/^https?:/, (route) => {
        const url = route.request().url();
        if (url.startsWith(site)) return route.continue();
        external.push(url);
        return route.abort();
      });
    }
    const page = await context.newPage();
    await page.goto(`${site}#/place/prt`);
    await expect(page.getByRole('heading', { name: 'Portugal', exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
    await page.getByRole('button', { name: /Open travel journal/ }).press('Enter');
    const journal = page.getByRole('dialog', { name: /Travel journal.*Portugal/ });
    await journal.getByRole('button', { name: 'Dream', exact: true }).click();
    await expect(journal.getByRole('status')).toContainText('Saved on this device');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: /Open travel journal/ })).toBeFocused();
    await page.getByRole('button', { name: 'Bucket List', exact: true }).click();
    await page.getByRole('button', { name: /Portugal Europe/ }).click();
    await expect(page.getByRole('heading', { name: 'Portugal', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Journal backups' }).click();
    const backups = page.getByRole('dialog', { name: 'Journal backups' });
    const exported = page.waitForEvent('download');
    await backups.getByRole('button', { name: 'Download backup' }).click();
    const file = await (await exported).path();

    const secondPage = await restored.newPage();
    await secondPage.goto(`${site}#/bucket-list`);
    await expect(secondPage.getByRole('heading', { name: 'No saved places yet' })).toBeVisible();
    await secondPage.getByRole('button', { name: 'Journal backups' }).click();
    const restore = secondPage.getByRole('dialog', { name: 'Journal backups' });
    await expect(restore.getByRole('button', { name: 'Choose backup file' })).toBeEnabled();
    await restore.getByLabel('Atlas backup file').setInputFiles(file);
    await expect(restore.getByRole('heading', { name: 'Restore preview' })).toBeFocused();
    await restore.getByRole('button', { name: 'Replace journal' }).click();
    await expect(restore.getByRole('status')).toHaveText('Journal restored on this device.');
    await restore.getByRole('button', { name: 'Close dialog' }).click();
    await expect(secondPage.getByRole('button', { name: /Portugal Europe/ })).toBeVisible();
    expect(external).toEqual([]);
  } finally {
    await restored.close();
    await context.close();
  }
});

test('release credits are reachable and readable from the map @hosted', async ({ page }) => {
  await page.goto('/atlas/');
  await page.getByText('Map information', { exact: true }).click();
  await page.getByRole('link', { name: 'Data credits and software licenses' }).click();
  await expect(page.getByRole('heading', { name: 'Credits and licenses' })).toBeVisible();
  const notices = await page.request.get('/atlas/licenses/bundled-dependencies.txt');
  expect(notices.ok()).toBe(true);
  expect(await notices.text()).toMatch(/react-dom [\d.]+/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('link', { name: 'Return to Atlas' }).click();
  await expect(page.getByRole('combobox')).toBeVisible();
});

test('a stale map chunk keeps the directory available through reload', async ({ page }) => {
  const staleChunk = '**/assets/MapView-*.js';
  await page.route(staleChunk, (route) => route.fulfill({ status: 404, body: 'Previous asset expired' }));
  await page.goto('/atlas/');
  await expect(page.getByRole('heading', { name: 'Map unavailable' })).toBeVisible();
  await page.getByRole('button', { name: 'Country directory' }).click();
  await page.getByRole('searchbox').fill('Norway');
  await page.getByRole('dialog').getByRole('button', { name: /^Norway / }).click();
  await expect(page.getByRole('heading', { name: 'Norway' })).toBeVisible();
  await page.unroute(staleChunk);
  await page.getByRole('button', { name: 'Reload Atlas' }).click();
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  await expect(page.getByRole('heading', { name: 'Norway' })).toBeVisible();
});

test('slow map loading and graphics context loss preserve the selected place', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium’s WebGL context-loss test extension.');
  let releaseGeometry: (() => void) | undefined;
  const geometry = new Promise<void>((resolve) => { releaseGeometry = resolve; });
  await page.route('**/countries.geojson', async (route) => {
    await geometry;
    await route.continue();
  });
  try {
    await page.goto('/atlas/#/place/fra', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Loading the world map' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'France', exact: true })).toBeVisible();
  } finally {
    releaseGeometry?.();
  }
  const atlas = page.getByRole('main');
  await expect(atlas).toHaveAttribute('data-map-state', 'ready');
  await page.locator('.maplibregl-canvas').evaluate((canvas) => {
    if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Map canvas is missing.');
    const extension = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context');
    if (!extension) throw new Error('The test browser does not expose WEBGL_lose_context.');
    extension.loseContext();
  });
  await expect(atlas).toHaveAttribute('data-map-state', 'unavailable');
  await expect(page.getByRole('heading', { name: 'France', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Retry map' }).click();
  await expect(atlas).toHaveAttribute('data-map-state', 'ready');
  await expect(page.getByRole('heading', { name: 'France', exact: true })).toBeVisible();
});
