import { expect, test } from '@playwright/test';

test('record the desktop cold-load and pan baseline', async ({ browser, baseURL }) => {
  test.skip(process.env.ATLAS_BASELINE !== '1', 'Run explicitly with npm run test:baseline.');
  test.setTimeout(60_000);
  const samples: { readyMs: number; gzipBytes: number }[] = [];
  for (let index = 0; index < 5; index++) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    try {
      const page = await context.newPage();
      const responses: Promise<number>[] = [];
      context.on('response', (response) => {
        responses.push(response.headerValue('content-length').then((length) => Number(length ?? '0')));
      });
      await page.addInitScript(() => {
        const observer = new MutationObserver(() => {
          if (document.querySelector('[data-map-state="ready"]')) {
            performance.mark('atlas-ready');
            observer.disconnect();
          }
        });
        observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-map-state'] });
      });
      const session = await context.newCDPSession(page);
      await session.send('Network.enable');
      await session.send('Network.setCacheDisabled', { cacheDisabled: true });
      await session.send('Network.emulateNetworkConditions', {
        offline: false, latency: 100, downloadThroughput: 1_250_000, uploadThroughput: 1_250_000,
      });
      await page.goto(`${baseURL}/atlas/`);
      await expect(page.getByRole('main')).toHaveAttribute('data-map-state', 'ready', { timeout: 10_000 });
      const readyMs = await page.evaluate(() => performance.getEntriesByName('atlas-ready')[0].startTime);
      const gzipBytes = (await Promise.all(responses)).reduce((sum, size) => sum + size, 0);
      samples.push({ readyMs: Math.round(readyMs), gzipBytes });

      if (index === 4) {
        const renderer = await page.evaluate(() => {
          const gl = document.querySelector('canvas')?.getContext('webgl2');
          const info = gl?.getExtension('WEBGL_debug_renderer_info');
          return info ? String(gl?.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'not reported';
        });
        console.log(`WebGL renderer: ${renderer}`);
        await page.mouse.move(720, 450);
        await page.mouse.down();
        const animationFrames = page.evaluate(() => new Promise<number>((resolve) => {
          const started = performance.now();
          let frames = 0;
          const next = (time: number) => {
            if (time - started >= 10_000) resolve(frames);
            else {
              frames++;
              requestAnimationFrame(next);
            }
          };
          requestAnimationFrame(next);
        }));
        const started = Date.now();
        while (Date.now() - started < 10_000) {
          const seconds = (Date.now() - started) / 1000;
          await page.mouse.move(720 + 240 * Math.sin(seconds * 2), 450 + 100 * Math.sin(seconds * 1.5));
        }
        await page.mouse.up();
        console.log(`Pan sample: ${(await animationFrames) / 10} browser animation frames per second`);

        const input = page.getByRole('combobox');
        await input.fill('Sao Paulo');
        await expect(page.getByRole('option').first()).toContainText('São Paulo');
        const queries = [
          ['Sao Paulo', 'São Paulo'], ['Santiago', 'Santiago'], ['Lisbon', 'Lisbon'],
          ['Fiji', 'Fiji'], ['Cote d\'Ivoire', 'Ivory Coast'],
        ];
        const searchTimes: number[] = [];
        for (let trial = 0; trial < 50; trial++) {
          const [query, label] = queries[(trial + 1) % queries.length];
          const start = performance.now();
          await input.fill(query);
          await expect(page.getByRole('option').first()).toContainText(label);
          searchTimes.push(performance.now() - start);
        }
        const p95 = searchTimes.sort((a, b) => a - b)[47];
        console.log(`Warm search p95: ${p95.toFixed(1)} ms over 50 queries`);
      }
    } finally {
      await context.close();
    }
  }
  console.log(`Chromium ${browser.version()} desktop samples, five cold starts:`, samples);
  expect(Math.max(...samples.map((sample) => sample.gzipBytes))).toBeLessThanOrEqual(2_000_000);
});
