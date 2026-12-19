import { defineConfig, devices } from "@playwright/test";

/**
 * The cockpit's own tests, run with:  npm run cockpit:test   (playwright test -c tests/cockpit)
 * The files end in .cockpit.ts, not .spec.ts, so the app's own Playwright run never picks them up.
 * Needs the cockpit schema seeded (npm run cockpit:db:seed) and the app running or startable.
 */
export default defineConfig({
  testDir: ".",
  testMatch: "**/*.cockpit.ts",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  outputDir: "../../test-results/cockpit",
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", trace: "retain-on-failure" },
  webServer: process.env.E2E_BASE_URL ? undefined : { command: "npm run start", url: "http://localhost:3000/api/cockpit/health", reuseExistingServer: true, timeout: 120_000, cwd: "../.." },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
