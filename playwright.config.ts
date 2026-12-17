import { defineConfig, devices } from '@playwright/test';

const metalBaseline = process.platform === 'darwin' && process.env.ATLAS_BASELINE === '1';
const browserName = process.env.ATLAS_BROWSER === 'firefox' ? 'firefox'
  : process.env.ATLAS_BROWSER === 'webkit' ? 'webkit' : 'chromium';
const desktop = browserName === 'firefox' ? 'Desktop Firefox' : browserName === 'webkit' ? 'Desktop Safari' : 'Desktop Chrome';
const site = process.env.ATLAS_SITE_URL;

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 25_000,
  use: {
    ...devices[desktop],
    browserName,
    baseURL: site ?? 'http://127.0.0.1:4179',
    ...(metalBaseline ? { channel: 'chromium' } : {}),
    launchOptions: browserName === 'chromium' ? {
      args: metalBaseline ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
    } : undefined,
    screenshot: 'only-on-failure',
  },
  webServer: site ? undefined : {
    command: 'node scripts/serve-test-build.mjs',
    url: 'http://127.0.0.1:4179/atlas/',
  },
});
