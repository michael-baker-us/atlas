import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function startTrail(page: Page, title: string) {
  await page.getByRole('button', { name: 'Take a trail' }).click();
  await page.getByRole('dialog', { name: 'Take a trail' }).getByRole('button', { name: new RegExp(title) }).click();
}

test('Atlantic trail supports Back, a city detour, Resume and saving a stop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1040, height: 690 });
  const photoRequests: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/photos/')) photoRequests.push(request.url());
  });
  await page.goto('/atlas/');
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready');
  expect(photoRequests).toEqual([]);
  await page.getByRole('button', { name: 'Take a trail' }).click();
  const picker = page.getByRole('dialog', { name: 'Take a trail' });
  await expect(picker.getByRole('button', { name: /Follow the Atlantic/ })).toBeVisible();
  expect(photoRequests).toEqual([]);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await picker.getByRole('button', { name: /Follow the Atlantic/ }).click();
  await expect(page).toHaveURL(/#\/trail\/atlantic\/1$/);
  await expect(page.getByRole('heading', { name: 'Lisbon', exact: true })).toBeFocused();
  await expect.poll(() => photoRequests.length).toBeGreaterThan(0);
  expect(photoRequests.every((path) => path.includes('lisbon-'))).toBe(true);
  const article = page.getByRole('article', { name: 'A tower on the Tagus' });
  await expect(article.getByRole('link', { name: 'UNESCO World Heritage Centre' })).toHaveAttribute('href', 'https://whc.unesco.org/en/list/263/');
  await expect(article.getByRole('link', { name: 'CC BY-SA 4.0' })).toBeVisible();

  await page.getByRole('button', { name: /Next stop.*Funchal/ }).click();
  await expect(page).toHaveURL(/#\/trail\/atlantic\/2$/);
  const funchal = page.getByRole('region', { name: 'Funchal' });
  await expect(funchal.getByRole('heading', { name: 'A city above its harbor' })).toBeVisible();
  const scroll = funchal.getByTestId('place-panel-scroll');
  await scroll.evaluate((element) => { element.scrollTop = 60; });

  async function detour() {
    await page.getByRole('combobox').fill('Porto');
    await page.getByRole('option', { name: 'Porto Porto, Portugal', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Porto', exact: true })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(0);
  }
  await detour();
  await page.goBack();
  await expect(page).toHaveURL(/#\/trail\/atlantic\/2$/);
  await expect(page.getByRole('heading', { name: 'Funchal', exact: true })).toBeFocused();
  const { scroll: restoredScroll, camera } = await page.evaluate(() => history.state);
  expect(restoredScroll).toBeGreaterThan(0);
  expect(camera.center[0]).toBeLessThan(-10);
  await expect.poll(() => scroll.evaluate((element) => element.scrollTop)).toBe(restoredScroll);

  await detour();
  await page.getByRole('button', { name: 'Resume trail', exact: true }).click();
  await expect(page).toHaveURL(/#\/trail\/atlantic\/2$/);
  await page.getByRole('button', { name: 'Pause trail' }).click();
  await expect(page).toHaveURL(/#\/place\/city-1159147945$/);
  await page.getByRole('button', { name: 'Resume trail', exact: true }).click();
  await expect(page).toHaveURL(/#\/trail\/atlantic\/2$/);
  await page.getByRole('button', { name: /Open travel journal/ }).click();
  const journal = page.getByRole('dialog', { name: /Travel journal.*Funchal/ });
  await journal.getByRole('button', { name: 'Want to visit' }).click();
  await expect(journal.getByRole('status')).toHaveText('Saved on this device.');
  await journal.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('button', { name: /Open travel journal.*Want to visit/ })).toBeVisible();
  await page.getByRole('button', { name: /Next stop.*Ponta Delgada/ }).click();
  await page.getByRole('button', { name: 'Finish trail' }).click();
  await expect(page).toHaveURL(/#\/place\/city-1159149431$/);
  await expect(page.getByRole('heading', { name: 'Ponta Delgada', exact: true })).toBeVisible();
});

test('a missing photo leaves the sourced story and next stop usable', async ({ page }) => {
  await page.route('**/photos/lisbon-*.webp', (route) => route.fulfill({ status: 404 }));
  const missing = page.waitForResponse((response) => response.url().includes('/photos/lisbon-') && response.status() === 404);
  await page.goto('/atlas/#/trail/atlantic/1');
  await missing;
  const profile = page.getByRole('article', { name: 'A tower on the Tagus' });
  await expect(profile).toBeVisible();
  await expect(profile.getByRole('img')).toHaveCount(0);
  await page.getByRole('button', { name: /Next stop.*Funchal/ }).click();
  await expect(page.getByRole('article', { name: 'A city above its harbor' }).getByRole('img')).toBeVisible();
});

test('the Kansai trail can be read and advanced without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type.startsWith('webgl')) return null;
      return Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/atlas/');
  await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'unavailable');
  await startTrail(page, 'From Kyoto to Osaka Bay');
  await expect(page.getByRole('heading', { name: 'Kyoto', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Next stop.*Ōsaka/ }).click();
  await expect(page.getByRole('article', { name: 'Theaters along the river' })).toBeVisible();
  await page.getByRole('button', { name: /Next stop.*Kōbe/ }).click();
  await expect(page.getByRole('article', { name: 'Between the bay and the mountains' })).toBeVisible();
});

test('the Andes trail reflows in a narrow touch viewport at 200% text size', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    viewport: { width: 320, height: 730 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    await page.goto(`${baseURL}/atlas/#/trail/andes/1`);
    const panel = page.getByRole('region', { name: 'Quito' });
    await expect(panel).toHaveAttribute('data-sheet', 'half');
    await panel.getByRole('button', { name: 'Expand place panel' }).tap();
    await page.addStyleTag({ content: 'html { font-size: 32px !important; }' });
    await expect(panel.getByRole('article')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const scroll = panel.getByTestId('place-panel-scroll');
    expect(await scroll.evaluate((body) => body.scrollWidth)).toBe(await scroll.evaluate((body) => body.clientWidth));
    await panel.getByRole('button', { name: /Next stop.*Cuenca/ }).tap();
    await expect(page.getByRole('region', { name: 'Cuenca' })).toHaveAttribute('data-sheet', 'full');
    await page.getByRole('button', { name: /Next stop.*Cusco/ }).tap();
    await expect(page.getByRole('article', { name: 'The streets of an Inca capital' })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  } finally {
    await context.close();
  }
});
