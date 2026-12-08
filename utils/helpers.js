const fs = require("node:fs");
const path = require("node:path");

const TEST_DATA_DIR = path.resolve(__dirname, "..", "test-data");

/**
 * Read and parse a test-data JSON file from the project's `test-data/` directory.
 *
 * @param {string} fileName File name, e.g. "inventoryData.json".
 * @returns {object} Parsed JSON content.
 * @throws {Error} If the file is missing or not valid JSON.
 */
function loadTestData(fileName) {
  if (!fileName || typeof fileName !== "string") {
    throw new Error("loadTestData: fileName must be a non-empty string.");
  }

  const filePath = path.join(TEST_DATA_DIR, fileName);

  if (!fs.existsSync(filePath)) {
    throw new Error(`loadTestData: "${fileName}" not found in test-data/.`);
  }

  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    throw new Error(
      `loadTestData: "${fileName}" is not valid JSON (${err.message}).`,
      { cause: err },
    );
  }
}

/**
 * Load test data and return one top-level key from it.
 *
 * @param {string} fileName File name, e.g. "technical-asset.json".
 * @param {string} key Top-level key to return, e.g. "validAsset".
 * @returns {any} The value stored under `key`.
 * @throws {Error} If the key is missing.
 */
function getTestData(fileName, key) {
  const data = loadTestData(fileName);

  if (key && !(key in data)) {
    throw new Error(`getTestData: key "${key}" not present in "${fileName}".`);
  }

  return key ? data[key] : data;
}

/**
 * Validate that an object contains the expected keys, each with a non-empty value.
 *
 * @param {object} record Data object to check.
 * @param {string[]} [keys] Field names that must be present and non-empty.
 *   An empty or omitted array validates nothing. Values such as `0` and
 *   `false` count as present; only `undefined`, `null`, and `""` do not.
 * @returns {object} The validated record.
 * @throws {Error} If the record is not an object, keys is not an array,
 *   or any required key is missing or empty.
 */
function requireFields(record, keys) {
  if (record === null || typeof record !== "object") {
    throw new Error("requireFields: record must be an object.");
  }

  if (keys === undefined || keys === null) {
    keys = [];
  }

  if (!Array.isArray(keys)) {
    throw new TypeError(
      "requireFields: keys must be an array of field names, got " +
        typeof keys + ".",
    );
  }

  const missing = keys.filter(
    (k) => record[k] === undefined || record[k] === null || record[k] === "",
  );

  if (missing.length > 0) {
    throw new Error(`requireFields: missing or empty field(s): ${missing.join(", ")}.`);
  }

  return record;
}

/**
 * Return a copy of a template object with selected fields overridden.
 * The original object is never mutated.
 *
 * @param {object} template Base record.
 * @param {object} [overrides] Fields to replace.
 * @returns {object} A new merged object.
 */
function buildRecord(template, overrides = {}) {
  if (template === null || typeof template !== "object") {
    throw new Error("buildRecord: template must be an object.");
  }

  return { ...template, ...overrides };
}

// Module-level monotonic counter so rapid consecutive calls within the
// same process produce distinct values even when they share a
// millisecond timestamp. It resets on every process start.
let valueSequence = 0;

/**
 * Produce a reasonably unique, human-readable value for test data
 * created by a test run.
 *
 * The value is prefixed with the Playwright worker index (when supplied),
 * a millisecond timestamp, and a process-local monotonic counter, so two
 * calls with the same prefix within one worker return distinct values
 * even in the same millisecond.
 *
 * @param {string} prefix Base name, e.g. "qa-user".
 * @param {number} [workerIndex] Playwright worker index, when running
 *   with parallel workers, so values are also distinct across workers.
 * @returns {string} A value such as "qa-user-w2-1700000000000-0001".
 *
 * Uniqueness guarantee: best-effort within a single machine and a single
 * Playwright run. Two separate processes or machines that share the same
 * prefix, worker index, and millisecond can still produce the same value,
 * and a run that crosses midnight or restarts will reuse sequence numbers.
 */
function uniqueValue(prefix, workerIndex) {
  valueSequence += 1;
  const base = prefix && prefix.length > 0 ? prefix : "value";
  const workerSuffix = workerIndex !== undefined ? `w${workerIndex}-` : "";
  const seq = String(valueSequence).padStart(4, "0");
  return `${base}-${workerSuffix}${Date.now()}-${seq}`;
}

/**
 * Select a value in a filter control, whether it is a native `<select>`
 * or one of the application's custom React filter dropdowns.
 *
 * Observed UI conventions (Phase 2 exploration):
 * - The rows-per-page control and some filters are native `<select>`
 *   elements; selecting by value (falling back to label) works there.
 * - Custom filter dropdowns are div-based controls with no combobox ARIA
 *   role. Opening the trigger shows the options, and option items expose
 *   the checkbox role; some modules (User Management) render them as
 *   plain text instead.
 *
 * @param {import("@playwright/test").Locator} combobox The filter control
 *   to operate on (native select element or custom dropdown trigger).
 * @param {string} value The option to select. For native selects, the
 *   option value is tried first, then the label.
 * @param {object} [options]
 * @param {import("@playwright/test").Locator} [options.scope] Container
 *   that scopes the option search (e.g. the active tab panel). The
 *   checkbox-role option search is scoped to it; it must not be nested
 *   inside the trigger element itself, or the trigger would match the
 *   text fallback. When omitted, the option's root is inferred from the
 *   combobox.
 * @param {number} [options.timeout] Timeout in ms for visibility and
 *   option assertions (default 10000).
 * @param {number} [options.clickTimeout] Timeout in ms for the option
 *   click itself (default 5000).
 * @returns {Promise<string>} How the selection was performed:
 *   "select" (native element), "checkbox" (option with checkbox role),
 *   or "text" (visible option text fallback).
 * @throws {Error} If the control is not visible/enabled, or no visible
 *   option matching `value` can be found (selection failures are never
 *   silently swallowed).
 */
async function selectFromCombobox(combobox, value, options = {}) {
  const {
    scope,
    timeout = 10000,
    clickTimeout = 5000,
  } = options;

  await combobox.waitFor({ state: "visible", timeout });
  const tagName = await combobox.evaluate(
    (element) => element.tagName.toLowerCase(),
    { timeout },
  );

  const text = String(value);

  // Native <select>: select by value, falling back to the label.
  if (tagName === "select") {
    try {
      await combobox.selectOption(text, { timeout });
    } catch {
      await combobox.selectOption({ label: text }, { timeout });
    }
    return "select";
  }

  await combobox.click({ timeout });

  // When a scope is not supplied, search the whole document. `combobox.page()`
  // resolves the owning Page so the helper works from any module.
  const optionRoot = scope || combobox.page().locator("body");

  // Preferred: option items exposing the checkbox role (Technical Assets,
  // Software Licenses, Request Approvals filters).
  const checkboxOption = optionRoot.getByRole("checkbox", {
    name: text,
    exact: true,
  });
  try {
    await checkboxOption.waitFor({ state: "visible", timeout });
    await checkboxOption.click({ timeout: clickTimeout });
    return "checkbox";
  } catch {
    // No checkbox-role option: this is the expected layout for modules
    // such as User Management, which render plain text options. Fall
    // through to the text-based branch; if that fails it still throws.
  }

  // Fallback: plain text options rendered alongside the trigger. Prefer
  // the last visible match when the search input's value is also visible,
  // mirroring the behaviour that worked in UserManagementPage.selectFilter.
  const textOption = optionRoot.getByText(text, { exact: true }).last();
  await textOption.waitFor({ state: "visible", timeout });
  await textOption.click({ timeout: clickTimeout });
  return "text";
}

module.exports = {
  loadTestData,
  getTestData,
  requireFields,
  buildRecord,
  uniqueValue,
  selectFromCombobox,
};
