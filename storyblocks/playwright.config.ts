import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests.
 *   npm run test:e2e          – the app without a server (desktop + phone + iPad)
 *   npm run test:e2e:server   – logins, classes and sync against a real server + PostgreSQL
 */
const APP = 'http://127.0.0.1:5199'
const SERVER = 'http://127.0.0.1:8788'
const withServer = !!process.env.E2E_SERVER

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: false,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { trace: 'off', locale: 'sv-SE' },
  projects: withServer
    ? [{ name: 'server', testMatch: /server\.spec\.ts/, use: { ...devices['Desktop Chrome'], baseURL: SERVER, viewport: { width: 1366, height: 900 } } }]
    : [
        { name: 'desktop', testIgnore: /server\.spec\.ts/, use: { ...devices['Desktop Chrome'], baseURL: APP, viewport: { width: 1366, height: 800 } } },
        { name: 'phone', testIgnore: /server\.spec\.ts/, use: { ...devices['Pixel 7'], baseURL: APP } },
        { name: 'ipad', testMatch: /(smoke|layout)\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 834, height: 1194 }, hasTouch: true, baseURL: APP } },
      ],
  webServer: withServer
    ? {
        command: 'npm run build && node --experimental-strip-types --disable-warning=ExperimentalWarning server/index.ts',
        url: `${SERVER}/api/health`,
        reuseExistingServer: false,
        timeout: 120_000,
        env: {
          PORT: '8788',
          DATABASE_URL: process.env.E2E_DATABASE_URL ?? 'postgres://storyblocks:storyblocks-local-dev@localhost:5432/storyblocks_test',
          ALLOW_TEACHER_SIGNUP: 'true',
        },
      }
    : {
        // VITE_OFFLINE_ONLY: the app runs exactly like the hosted demo, with no server.
        command: 'npx vite --port 5199 --strictPort --host 127.0.0.1',
        stdout: 'pipe',
        url: APP,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
        env: { VITE_OFFLINE_ONLY: 'true' },
      },
})
