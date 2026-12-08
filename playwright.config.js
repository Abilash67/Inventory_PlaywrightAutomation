const { defineConfig, devices } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const { getEnvironment } = require("./config/environments");

// Load a local gitignored `.env` file (if present) before any
// environment-driven resolution: getEnvironment() reads TEST_ENV/BASE_URL
// below, and config/credentials.js reads TEST_USER_EMAIL/TEST_USER_PASSWORD
// lazily at test time. process.loadEnvFile never overrides variables that
// are already set in the environment, so real env values (shell exports,
// GitHub Actions repository secrets) always take precedence over the local
// file. A missing .env is not an error: credential validation in
// config/credentials.js fail-fasts with an actionable message instead.
// See .env.example for the template (copy it to .env and fill in values).
const localEnvFile = path.resolve(__dirname, ".env");
if (fs.existsSync(localEnvFile)) {
  process.loadEnvFile(localEnvFile);
}

const { baseURL } = getEnvironment();
const isCI = Boolean(process.env.CI);

const authState = path.resolve(__dirname, "auth/auth.json");

module.exports = defineConfig({
  testDir: "./tests",

  timeout: 60000,

  fullyParallel: true,

  forbidOnly: isCI,

  retries: isCI ? 2 : 1,

  workers: 1,

  expect: {
    timeout: 10000,
  },

  use: {
    baseURL,

    headless: process.env.HEADLESS === "true",

    viewport: {
      width: 1536,
      height: 864,
    },

    actionTimeout: 30000,

    navigationTimeout: 30000,

    screenshot: "only-on-failure",

    video: "retain-on-failure",

    trace: "retain-on-failure",
  },

  projects: [
    // ============================================================
    // AUTHENTICATION SETUP
    // ============================================================

    {
      name: "setup",
      testMatch: "authentication/auth.setup.js",
    },

    // ============================================================
    // LOGIN - CHROMIUM
    // ============================================================

    {
      name: "login",
      testMatch: "authentication/login.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // LOGIN - FIREFOX
    // ============================================================

    {
      name: "login-firefox",
      testMatch: "authentication/login.spec.js",
      use: {
        ...devices["Desktop Firefox"],
        browserName: "firefox",
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // LOGIN - WEBKIT
    // ============================================================

    {
      name: "login-webkit",
      testMatch: "authentication/login.spec.js",
      use: {
        ...devices["Desktop Safari"],
        browserName: "webkit",
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // DASHBOARD - CHROMIUM
    // ============================================================

    {
      name: "dashboard",
      testMatch: "dashboard/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // DASHBOARD - FIREFOX
    // ============================================================

    {
      name: "dashboard-firefox",
      testMatch: "dashboard/*.spec.js",
      use: {
        ...devices["Desktop Firefox"],
        browserName: "firefox",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // DASHBOARD - WEBKIT
    // ============================================================

    {
      name: "dashboard-webkit",
      testMatch: "dashboard/*.spec.js",
      use: {
        ...devices["Desktop Safari"],
        browserName: "webkit",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // PROFILE - CHROMIUM
    // ============================================================

    {
      name: "profile",
      testMatch: "profile/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // PROFILE - FIREFOX
    // ============================================================

    {
      name: "profile-firefox",
      testMatch: "profile/*.spec.js",
      use: {
        ...devices["Desktop Firefox"],
        browserName: "firefox",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // PROFILE - WEBKIT
    // ============================================================

    {
      name: "profile-webkit",
      testMatch: "profile/*.spec.js",
      use: {
        ...devices["Desktop Safari"],
        browserName: "webkit",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // INVENTORY - CHROMIUM
    // ============================================================

    {
      name: "inventory",
      testMatch: "inventory/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // INVENTORY - FIREFOX
    // ============================================================

    {
      name: "inventory-firefox",
      testMatch: "inventory/*.spec.js",
      use: {
        ...devices["Desktop Firefox"],
        browserName: "firefox",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // INVENTORY - WEBKIT
    // ============================================================

    {
      name: "inventory-webkit",
      testMatch: "inventory/*.spec.js",
      use: {
        ...devices["Desktop Safari"],
        browserName: "webkit",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // USER MANAGEMENT - CHROMIUM
    // ============================================================

    {
      name: "user-management",
      testMatch: "user-management/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // USER MANAGEMENT - FIREFOX
    // ============================================================

    {
      name: "user-management-firefox",
      testMatch: "user-management/*.spec.js",
      use: {
        ...devices["Desktop Firefox"],
        browserName: "firefox",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // USER MANAGEMENT - WEBKIT
    // ============================================================

    {
      name: "user-management-webkit",
      testMatch: "user-management/*.spec.js",
      use: {
        ...devices["Desktop Safari"],
        browserName: "webkit",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // ASSET MANAGEMENT - CHROMIUM
    // ============================================================

    {
      name: "asset-management",
      testMatch: "asset-management/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // ASSET MANAGEMENT - FIREFOX
    // ============================================================

    {
      name: "asset-management-firefox",
      testMatch: "asset-management/*.spec.js",
      use: {
        ...devices["Desktop Firefox"],
        browserName: "firefox",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // ASSET MANAGEMENT - WEBKIT
    // ============================================================

    {
      name: "asset-management-webkit",
      testMatch: "asset-management/*.spec.js",
      use: {
        ...devices["Desktop Safari"],
        browserName: "webkit",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // LOGOUT - CHROMIUM
    // ============================================================

    {
      name: "logout",
      testMatch: "authentication/logout.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // LOGOUT - FIREFOX
    // ============================================================

    {
      name: "logout-firefox",
      testMatch: "authentication/logout.spec.js",
      use: {
        ...devices["Desktop Firefox"],
        browserName: "firefox",
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // LOGOUT - WEBKIT
    // ============================================================

    {
      name: "logout-webkit",
      testMatch: "authentication/logout.spec.js",
      use: {
        ...devices["Desktop Safari"],
        browserName: "webkit",
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // REQUEST APPROVALS - CHROMIUM
    // ============================================================

    {
      name: "request-approvals",
      testMatch: "request-approvals/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // REQUEST APPROVALS - FIREFOX
    // ============================================================

    {
      name: "request-approvals-firefox",
      testMatch: "request-approvals/*.spec.js",
      use: {
        ...devices["Desktop Firefox"],
        browserName: "firefox",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // REQUEST APPROVALS - WEBKIT
    // ============================================================

    {
      name: "request-approvals-webkit",
      testMatch: "request-approvals/*.spec.js",
      use: {
        ...devices["Desktop Safari"],
        browserName: "webkit",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // EMPLOYEE SUPPORT - CHROMIUM
    //
    // Chromium-only execution policy (see CLAUDE.md, Browser
    // Execution Policy): no firefox/webkit variants are defined
    // for this module.
    // ============================================================

    {
      name: "employee-support",
      testMatch: "employee-support/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // CONFIGURATIONS - CHROMIUM
    //
    // Chromium-only execution policy (see CLAUDE.md, Browser
    // Execution Policy): no firefox/webkit variants are defined
    // for this module.
    // ============================================================

    {
      name: "configurations",
      testMatch: "configurations/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // ROLE MANAGEMENT - CHROMIUM
    //
    // Chromium-only execution policy (see CLAUDE.md, Browser
    // Execution Policy): no firefox/webkit variants are defined
    // for this module.
    // ============================================================

    {
      name: "role-management",
      testMatch: "role-management/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // HR REQUESTS - CHROMIUM
    // ============================================================

    {
      name: "hr-requests",
      testMatch: "hr-requests/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // INCIDENT REPORTS - CHROMIUM
    // ============================================================

    {
      name: "incident-reports",
      testMatch: "incident-reports/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // REQUEST TRACKER - CHROMIUM
    // ============================================================

    {
      name: "request-tracker",
      testMatch: "request-tracker/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // PURCHASE MODULE - CHROMIUM
    // ============================================================

    {
      name: "purchase-module",
      testMatch: "purchase-module/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },

    // ============================================================
    // COMPLIANCE - CHROMIUM
    // ============================================================

    {
      name: "compliance",
      testMatch: "compliance/*.spec.js",
      use: {
        ...devices["Desktop Chrome"],
        browserName: "chromium",
        storageState: authState,
      },
      dependencies: ["setup"],
    },
  ],

  reporter: [
    [
      "html",
      {
        outputFolder: "playwright-report",
        open: "never",
      },
    ],

    ["list"],

    [
      "allure-playwright",
      {
        resultsDir: "allure-results",
      },
    ],
  ],
});
