import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function choose(page: Page, name: string) {
  await page.getByRole('button', { name: 'Country directory' }).click();
  await page.getByRole('searchbox').fill(name);
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(`^${name} `) }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}

test('production map selects France and Norway independently with only local requests', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const errors: string[] = [];
  const external: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', (route) => {
    if (route.request().url().startsWith('http://127.0.0.1:4179/atlas/')) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  await page.goto('/atlas/');
  const atlas = page.getByRole('main');
  await expect(atlas).toHaveAttribute('data-map-state', 'ready');
  const canvas = page.locator('.maplibregl-canvas');
  expect((await canvas.boundingBox())?.height).toBe(900);
  await canvas.click({ position: { x: 703, y: 379 } });
  await expect(page.getByRole('heading', { name: 'France', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/#\/place\/fra$/);
  await choose(page, 'Norway');
  await expect(page).toHaveURL(/#\/place\/nor$/);
  await expect(page.getByRole('heading', { name: 'France', exact: true })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Norway', exact: true })).toBeVisible();
  await expect(atlas).toHaveAttribute('data-map-state', 'ready');
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('opening the directory and closing it works by keyboard', async ({ page }) => {
  await page.goto('/atlas/');
  await expect(page.getByRole('button', { name: 'Country directory' })).toBeEnabled();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to place search' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('combobox')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Country directory' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('searchbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Country directory' })).toBeFocused();
});

test('directory selection remains available with WebGL disabled', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type.startsWith('webgl')) return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/atlas/');
  await expect(page.getByRole('heading', { name: 'Map unavailable' })).toBeVisible();
  await choose(page, 'Norway');
  await expect(page.getByRole('status')).toHaveText('Selected Norway');
  await page.getByRole('button', { name: 'Country directory' }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('a missing geometry file surfaces recovery and retains the selected country', async ({ page }) => {
  const pattern = '**/countries.geojson';
  await page.route(pattern, (route) => route.fulfill({ status: 404, body: 'Missing geometry' }));
  await page.goto('/atlas/#/place/fra');
  await expect(page.getByRole('heading', { name: 'Map unavailable' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'France', exact: true })).toBeVisible();
  await page.unroute(pattern);
  await page.getByRole('button', { name: 'Retry map' }).click();
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  await expect(page.getByRole('heading', { name: 'France', exact: true })).toBeVisible();
});

test('the map and directory fit a narrow touch viewport', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  });
  const page = await context.newPage();
  try {
    await page.goto('/atlas/');
    await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
    await page.getByRole('button', { name: 'Zoom in' }).tap();
    await page.getByRole('button', { name: 'Reset world view' }).tap();
    await choose(page, 'Norway');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  } finally {
    await context.close();
  }
});
