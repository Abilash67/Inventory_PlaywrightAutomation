const { test: appTest, expect } = require("./appFixtures");

const {
  loadTestData,
  getTestData,
  requireFields,
  buildRecord,
  uniqueValue,
} = require("../utils/helpers");

/**
 * Phase 2 test-data fixture.
 *
 * Built on top of `appFixtures` so a spec can consume `testData` *and* the
 * existing page-object fixtures (loginPage, inventoryPage, …) from the same
 * import. Composition is one-directional (test-data -> appFixtures); there
 * is no circular import and no change to `appFixtures` behavior.
 *
 * Usage (from a spec inside tests/<module>/):
 *
 *   const { test, expect } = require("../../fixtures/test-data");
 *
 *   test("example", async ({ testData, technicalAssetPage }) => {
 *     const asset = testData.requireFields(
 *       testData.get("technical-asset.json", "validAsset"),
 *       ["assetType", "location", "status"],
 *     );
 *     // use asset …
 *   });
 *
 * This fixture is opt-in: existing specs that use `appFixtures` are
 * unaffected and can adopt it one at a time.
 *
 * NOTE ON DATA CONSISTENCY: the inventory test-data files currently hold
 * diverging filter values (e.g. `inventoryData.json` vs. `technical-asset.json`
 * vs. values hardcoded in the specs). This fixture deliberately does NOT
 * invent or override a "canonical" set of values — reconciling those is a
 * separate data decision, not part of this utility.
 */
const test = appTest.extend({
  // A single accessor object so fixtures stay small and specs read clearly.
  // Playwright fixture contract: the first parameter must be the fixture
  // options object (an empty destructure when no fixtures are consumed). The
  // `no-empty-pattern` rule is satisfied via an inline disable below.
  // eslint-disable-next-line no-empty-pattern
  testData: async ({}, use) => {
    const api = {
      load: loadTestData,
      get: getTestData,
      requireFields,
      buildRecord,
      uniqueValue,
    };
    await use(api);
  },
});

module.exports = {
  test,
  // Re-export the `expect` that appFixtures provides (it re-exports the
  // base framework `expect`).
  expect,
};
