import { defineConfig } from "@playwright/test";

/** Uses the console in a browser, with a real gateway behind it. */
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/gateway.ts",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  // All tests change the same gateway.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { trace: "retain-on-failure" },
});
