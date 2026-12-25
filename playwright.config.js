import { defineConfig } from '@playwright/test';

const sizes = { desktop: { width: 1280, height: 720 }, mobile: { width: 390, height: 844 } };
const port = 6767;

export default defineConfig({
  testDir: 'test/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: { command: `node test/browser/server.js ${port}`, port, reuseExistingServer: false },
  projects: ['chromium', 'firefox', 'webkit'].flatMap((browserName) =>
    Object.entries(sizes).map(([size, viewport]) => ({
      name: `${browserName}-${size}`,
      use: { browserName, viewport, hasTouch: size === 'mobile' },
    }))),
});
