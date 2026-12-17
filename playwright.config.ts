import { defineConfig, devices } from '@playwright/test';

const metalBaseline = process.platform === 'darwin' && process.env.ATLAS_BASELINE === '1';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 25_000,
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:4179',
    ...(metalBaseline ? { channel: 'chromium' } : {}),
    launchOptions: { args: metalBaseline ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'] },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node scripts/serve-test-build.mjs',
    url: 'http://127.0.0.1:4179/atlas/',
  },
});
