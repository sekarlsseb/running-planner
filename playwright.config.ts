import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

if (existsSync('.env')) process.loadEnvFile('.env')

/*
 * E2E tests run the real app (Vite + API) on separate ports against the TEST
 * database, and read magic-link emails from Mailpit.
 * Requirements: Postgres reachable via TEST_DATABASE_URL and Mailpit running
 * (docker compose -f docker-compose.dev.yml up -d).
 */
const API_PORT = 3100
const WEB_PORT = 5174
export const BASE_URL = `http://localhost:${WEB_PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // dev:e2e bypasses Vite's one-dev-server-per-project lock, so e2e can run next to `npm run dev`
    command: 'npm run db:migrate && npm run db:seed && npm run dev:e2e',
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
      API_PORT: String(API_PORT),
      VITE_PORT: String(WEB_PORT),
      BETTER_AUTH_URL: BASE_URL,
      ALLOW_SIGNUP: 'true',
      SEED_ADMIN_EMAIL: 'e2e-admin@running-planner.local',
      SEED_USER_EMAIL: 'e2e-user@running-planner.local',
    },
  },
})
