import path from "node:path";
import { defineConfig } from "@playwright/test";

// The tests use their own ports and data file, so they can run next to the app
// and never touch your board.
const apiPort = "3101";
const appUrl = "http://127.0.0.1:5174";
const dataFile = path.resolve("test-results/projects.json");
process.env.REPODECK_TEST_DATA = dataFile;

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results/output",
  workers: 1,
  use: {
    baseURL: appUrl,
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npm run server",
      url: `http://127.0.0.1:${apiPort}/api/projects`,
      env: { API_PORT: apiPort, REPODECK_DATA: dataFile },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "npm run dev -- --host 127.0.0.1 --port 5174 --strictPort",
      url: appUrl,
      env: { API_PORT: apiPort },
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
});
