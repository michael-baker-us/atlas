import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function search(page: Page, query: string, result: RegExp) {
  await page.getByRole('combobox').fill(query);
  await page.getByRole('option', { name: result }).first().click();
}

test('keyboard search matches São Paulo and disambiguates Santiago by country', async ({ page }) => {
  await page.goto('/atlas/');
  const input = page.getByRole('combobox');
  await input.fill('Sao Paulo');
  await expect(page.getByRole('option').first()).toContainText('São Paulo');
  await input.press('ArrowDown');
  await expect(page.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  expect(await input.getAttribute('aria-activedescendant')).toBe(await page.getByRole('option').first().getAttribute('id'));
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await input.press('Enter');
  const heading = page.getByRole('heading', { name: 'São Paulo', exact: true });
  await expect(heading).toBeVisible();
  await expect(heading).toBeFocused();
  await input.fill('Santiago');
  await expect(page.getByRole('option', { name: /Santiago.*Chile/ }).first()).toBeVisible();
  await page.getByRole('option', { name: /Santiago.*Dominican Republic/ }).click();
  await expect(page.getByRole('region', { name: 'Santiago' })).toContainText('Dominican Republic');
});

test('country to city to Back restores the country and its list position', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 990, height: 565 });
  await page.goto('/atlas/');
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  await search(page, 'Portugal', /^Portugal Europe$/);
  const panel = page.getByRole('region', { name: 'Portugal' });
  await expect(panel.getByRole('button', { name: 'Porto' })).toBeVisible();
  await page.getByRole('button', { name: 'Zoom in' }).click();
  const scroll = panel.getByTestId('place-panel-scroll');
  await scroll.evaluate((element) => { element.scrollTop = 60; });
  await panel.getByRole('button', { name: 'Porto' }).click();
  await expect(page.getByRole('heading', { name: 'Porto', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous place view' }).click();
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(/#\/place\/prt$/);
  const state = await page.evaluate(() => history.state);
  expect(state.camera.center[0]).toBeLessThan(1);
  expect(state.camera.zoom).toBeGreaterThan(3);
  expect(state.scroll).toBeGreaterThan(0);
  await expect.poll(() => scroll.evaluate((element) => element.scrollTop)).toBe(state.scroll);
  await panel.getByRole('button', { name: 'Porto' }).click();
  await page.goBack();
  const restored = await page.evaluate(() => history.state.camera);
  expect(restored).toEqual(state.camera);
});

test('Monaco has a touch target separate from the surrounding country', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}/atlas/`);
    await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
    await search(page, 'Monaco', /^Monaco Europe$/);
    const sheet = await page.getByRole('region', { name: 'Monaco' }).boundingBox();
    expect(sheet).not.toBeNull();
    await page.getByRole('button', { name: 'Close place details' }).tap();
    // The small Monaco bounds are centered in the viewport after the sheet's inset.
    const y = Math.round((844 + 132 - sheet!.height - 50) / 2);
    await page.locator('.maplibregl-canvas').tap({ position: { x: 198, y } });
    await expect(page.getByRole('heading', { name: 'Monaco', exact: true })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test('a new search selection interrupts an in-progress camera move', async ({ page }) => {
  await page.goto('/atlas/');
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  await search(page, 'Norway', /^Norway Europe$/);
  await search(page, 'Fiji', /^Fiji Oceania$/);
  await expect(page.getByRole('heading', { name: 'Fiji', exact: true })).toBeVisible();
  await page.waitForTimeout(560); // Allow the deliberate 520 ms camera transition to settle.
  await search(page, 'France', /^France Europe$/);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Fiji', exact: true })).toBeVisible();
  const { camera } = await page.evaluate(() => history.state);
  expect(Math.abs(camera.center[0])).toBeGreaterThan(165);
  expect(camera.zoom).toBeGreaterThan(4);
});

test('missing and malformed city data leave country results and permit a retry', async ({ page }) => {
  const pattern = '**/cities.json';
  await page.route(pattern, (route) => route.fulfill({ status: 404, body: '{}' }));
  await page.goto('/atlas/');
  await page.getByRole('combobox').fill('France');
  await expect(page.getByRole('option', { name: 'France Europe' })).toBeVisible();
  await expect(page.getByText('City results are unavailable.')).toBeVisible();
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  await page.unroute(pattern);
  await page.route(pattern, (route) => route.fulfill({ json: { invalid: true } }));
  await page.getByRole('button', { name: 'Retry cities', exact: true }).click();
  await expect(page.getByText('City results are unavailable.')).toBeVisible();
  await page.unroute(pattern);
  await page.getByRole('button', { name: 'Retry cities', exact: true }).click();
  await search(page, 'Sao Paulo', /^São Paulo .*Brazil$/);
  await expect(page.getByRole('heading', { name: 'São Paulo', exact: true })).toBeVisible();
});

test('city deep links work on a touch viewport and the sheet has three sizes', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}/atlas/#/place/city-1159151621`);
    const panel = page.getByRole('region', { name: 'São Paulo' });
    await expect(panel).toHaveAttribute('data-sheet', 'peek');
    await page.getByRole('button', { name: 'Expand place panel' }).tap();
    await expect(panel).toHaveAttribute('data-sheet', 'half');
    await expect(panel.getByRole('button', { name: 'Brazil' })).toBeVisible();
    await page.getByRole('button', { name: 'Expand place panel' }).tap();
    await expect(panel).toHaveAttribute('data-sheet', 'full');
    await page.getByRole('button', { name: 'Collapse place panel' }).tap();
    await expect(panel).toHaveAttribute('data-sheet', 'half');
    await page.getByRole('button', { name: 'Close place details' }).tap();
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole('combobox')).toBeFocused();
  } finally {
    await context.close();
  }
});

test('Fiji frames across the antimeridian and map layers respond', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/atlas/');
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  await search(page, 'Fiji', /^Fiji Oceania$/);
  await expect(page.getByRole('heading', { name: 'Fiji', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Map layers' }).click();
  await page.getByRole('checkbox', { name: 'City labels' }).uncheck();
  await page.getByRole('checkbox', { name: 'Coordinate grid' }).uncheck();
  await page.getByRole('checkbox', { name: 'Political borders' }).uncheck();
  await expect(page.getByRole('checkbox', { name: 'City labels' })).not.toBeChecked();
  await search(page, 'Norway', /^Norway Europe$/);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Fiji', exact: true })).toBeVisible();
  const { camera } = await page.evaluate(() => history.state);
  expect(Math.abs(camera.center[0])).toBeGreaterThan(165);
  expect(camera.zoom).toBeGreaterThan(4);
});
