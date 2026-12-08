const { test: base, expect } = require("@playwright/test");

const LoginPage = require("../pages/authentication/LoginPage");
const DashboardPage = require("../pages/dashboard/DashboardPage");
const NavigationPage = require("../pages/Common/NavigationPage");

const {
  InventoryPage,
} = require("../pages/inventory/InventoryPage");

// FIX: Import the named export correctly
const {
  TechnicalAssetPage,
} = require("../pages/inventory/TechnicalAssetPage");

const {
  SoftwareLicensePage,
} = require("../pages/inventory/SoftwareLicensePage");

const {
  InfrastructureAssetPage,
} = require("../pages/inventory/InfrastructureAssetPage");

const {
  RequestApprovalsPage,
} = require("../pages/request-approvals/RequestApprovalsPage");

const test = base.extend({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },

  navigationPage: async ({ page }, use) => {
    await use(new NavigationPage(page));
  },

  inventoryPage: async ({ page }, use) => {
    await use(new InventoryPage(page));
  },

  technicalAssetPage: async ({ page }, use) => {
    await use(new TechnicalAssetPage(page));
  },

  softwareLicensePage: async ({ page }, use) => {
    await use(new SoftwareLicensePage(page));
  },

  infrastructureAssetPage: async ({ page }, use) => {
    await use(new InfrastructureAssetPage(page));
  },

  requestApprovalsPage: async ({ page }, use) => {
    await use(new RequestApprovalsPage(page));
  },
});

module.exports = {
  test,
  expect,
};