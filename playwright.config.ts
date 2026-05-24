import { defineConfig } from '@playwright/test'

// Port is overridable so the harness can run against an already-running dev server,
// or step aside when something else holds 3000.
const PORT = Number(process.env.PORT ?? 3000)
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`
const EXTERNAL = Boolean(process.env.BASE_URL)

export default defineConfig({
  testDir: './tests',
  timeout: 240_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'off',
  },
  ...(EXTERNAL
    ? {}
    : {
        webServer: {
          command: `bun run dev --port ${PORT}`,
          port: PORT,
          reuseExistingServer: true,
          timeout: 120_000,
        },
      }),
})
