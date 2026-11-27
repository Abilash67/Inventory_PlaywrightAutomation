// Standalone runner config for the self-healing utility tests.
//
// The root playwright.config.js scopes every project with a per-directory
// testMatch (e.g. "inventory/*.spec.js") and a "setup" project that performs
// authenticated application login. To keep these tests fully isolated —
// no application access, no setup project, no auth.json — they run under
// this side-by-side config instead of the root one:
//
//   npx playwright test -c tests/self-heal/self-heal.config.js
//
// The root config file itself is not modified; this file only re-exports it
// with the projects list replaced by a single headless-chromium project.
const path = require("node:path");
const { defineConfig } = require("@playwright/test");
const base = require("../../playwright.config.js");

// `base` is the configured object; the top-level `use` (timeouts,
// screenshot/trace on failure, baseURL) is kept as-is; projects and
// reporting are replaced. testDir/outputDir are relative to this config
// file's directory (tests/self-heal/), so artifact paths are pinned to the
// repository root (both are gitignored), keeping the working tree clean.
// base.use may be an object or a resolve function, so handle both.
const baseUse = typeof base.use === "function" ? {} : { ...base.use };

const config = {
  ...base,
  testDir: ".",
  retries: 0,
  outputDir: path.resolve(__dirname, "..", "..", "test-results"),
  // HTML report is pinned to a gitignored, self-heal-specific folder OUTSIDE
  // the test outputDir (test-results/). Pinning it under test-results/ caused
  // Playwright's "HTML reporter output folder clashes with the tests output
  // folder" Configuration Error; a sibling subfolder of the framework's
  // default report dir avoids that and still never overwrites
  // playwright-report/index.html. A list reporter is also kept for the console.
  reporter: [
    ["list"],
    [
      "html",
      {
        outputFolder: path.resolve(__dirname, "..", "..", "playwright-report", "self-heal"),
        open: "never",
      },
    ],
  ],
  projects: [
    {
      name: "self-heal",
      testMatch: "*.spec.js",
      use: { ...baseUse, browserName: "chromium", headless: true },
    },
  ],
};

module.exports = defineConfig(config);
