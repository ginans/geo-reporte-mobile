import fs from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

const hasSystemChrome =
  process.platform === 'linux' &&
  (fs.existsSync('/usr/bin/google-chrome') || fs.existsSync('/usr/bin/google-chrome-stable'));

const browserChannel =
  process.env.PLAYWRIGHT_CHANNEL === 'bundled'
    ? undefined
    : process.env.PLAYWRIGHT_CHANNEL || (hasSystemChrome ? 'chrome' : undefined);

const { defaultBrowserType: _pixelBrowser, ...pixel7Preset } = devices['Pixel 7'];
const { defaultBrowserType: _iosBrowser, ...iPhone15Preset } = devices['iPhone 15'];

const galaxyTabS10FePreset = {
  userAgent:
    'Mozilla/5.0 (Linux; Android 15; SM-X520) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36',
  viewport: { width: 720, height: 1152 },
  screen: { width: 720, height: 1152 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
} as const;

const useWebKitForIos = process.env.PLAYWRIGHT_IOS_ENGINE === 'webkit';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  fullyParallel: false,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:8081',
    headless: true,
    geolocation: { latitude: -33.4489, longitude: -70.6693 },
    permissions: ['geolocation'],
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'android-pixel7',
      use: {
        ...pixel7Preset,
        browserName: 'chromium',
        ...(browserChannel ? { channel: browserChannel } : {}),
      },
    },
    {
      name: 'ios-iphone15',
      use: useWebKitForIos
        ? {
            ...iPhone15Preset,
            browserName: 'webkit',
          }
        : {
            ...iPhone15Preset,
            browserName: 'chromium',
            ...(browserChannel ? { channel: browserChannel } : {}),
          },
    },
    {
      name: 'tablet-galaxy-tab-s10-fe',
      use: {
        ...galaxyTabS10FePreset,
        browserName: 'chromium',
        ...(browserChannel ? { channel: browserChannel } : {}),
      },
    },
  ],
  webServer: {
    command: 'npx expo start --web --port 8081',
    url: 'http://localhost:8081',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
