# Inventory Playwright Automation

End-to-end automation framework for the Inventory application using Playwright and JavaScript (CommonJS).

**Target Application:** https://inventoryqa.techversantinfotech.com
**Test Environment:** QA (the only environment currently wired up; `staging`/`production` config files exist but are empty placeholders)

---

## What this project is (three questions, answered quickly)

1. **What does it do today?** It provides a modular Page-Object-Model framework with reusable fixtures, secure environment-based credential handling, structured test data, cross-browser project configuration, HTML/Allure/trace reporting, and a two-job CI pipeline. Application tests cover **authentication (login/logout), dashboard, profile, inventory (technical / software / infrastructure assets + the self-heal pilot), user management, and asset management** — 364 discovered tests across the root configuration (verified via `npx playwright test --list`, 2026-11-03). Ten further module spec files exist but are **empty placeholders** (see §Test organization).
2. **What is the main engineering focus?** Developing a **controlled, deterministic self-healing capability** that extends — not replaces — the framework: explicit fallback locators only, single execution of business actions, postcondition-based verification of the intended outcome, structured recovery records attached to tests, and transparent failure when an outcome cannot be verified.
3. **What is next?** A **Technical Assets self-healing pilot** is implemented (source-complete, postcondition corrected) and awaits an approved live run. Beyond that: expand controlled self-healing to selected Inventory workflows, improve failure diagnostics, and explore AI-assisted analysis **only when justified and approved**. None of the roadmap items in §Roadmap are implemented.

**Status labels used throughout this document**

| Label | Meaning |
|---|---|
| **Implemented** | Source code present in the repository |
| **Verified** | Behavior confirmed by executed tests or live observation (noted where applicable) |
| **Partially implemented** | Some parts exist, others are missing or placeholders |
| **Not yet verified** | Implemented in source, but runtime proof has not been obtained |
| **Planned** | Roadmap only; no code exists |

---

## Current implementation status

| Area | Status | Evidence |
|---|---|---|
| Framework: POM, fixtures, projects, auth setup, reporting | **Implemented + Verified** (Chromium) | Executed runs in prior audit phases; 364-test discovery is clean |
| Firefox / WebKit projects | **Implemented, not yet runtime-verified** | Configured; only Chromium has been exercised |
| Deterministic self-healing utility (`utils/selfHeal.js`) | **Implemented + Verified** (isolated DOM, 13 tests) | Local DOM suite passes; no live-app use |
| Failure-path attachment retention | **Verified by execution** | Intentionally-failing self-heal test; recovery JSON retained on the failed test in the HTML report |
| Technical Assets self-heal pilot (`tests/inventory/technical-asset-selfheal-pilot.spec.js`) | **Implemented; live behavior NOT yet verified** | Two live runs failed on an async search-settle race and each created one identified QA record; the postcondition fix is source-only and awaits an approved live run |
| Application module specs | **10 of 21 modules active; 11 spec files are empty placeholders** | File sizes; 364-test discovery includes only the 11 files with tests |
| Staging / production environments | **Partially implemented** | `config/staging.config.js` and `config/production.config.js` are 0 bytes; `TEST_ENV` only accepts `qa` |
| CI pipeline | **Implemented; authenticated job never green yet** | `framework-only` job is gated on lint + discovery only; `smoke-chromium` requires secrets + repo variable + rotated QA password |
| Intelligent failure analysis / AI-assisted tooling / Jira | **Planned — not implemented** | No AI services, model integrations, `.mcp.json`, or issue-tracker code exists in this repository |

---

## Key capabilities

- **Page Object Model** — 22 page-object files under `pages/`; shared `BasePage`, `NavigationPage`, `HeaderPage`.
- **Fixture composition** — `fixtures/appFixtures.js` (page objects), `fixtures/test-data.js` (test-data APIs on top of appFixtures), `fixtures/selfHeal.js` (opt-in self-healing on top of appFixtures). Composition is one-directional; importing one fixture never changes the others.
- **Deterministic self-healing** — see §Self-healing design.
- **Structured test data** — `test-data/*.json` + `utils/helpers.js` (`loadTestData`, `getTestData`, `requireFields`, `buildRecord`, `uniqueValue`).
- **Cross-browser projects** — 24 Playwright projects: `setup` + 7 module groups × (chromium, firefox, webkit).
- **Reporting and diagnostics** — HTML + list + Allure reporters; screenshot/video/trace on failure; per-test self-heal recovery attachments.
- **Secure configuration** — credentials from environment variables only; no committed secrets; gitignored auth artifacts.
- **CI/CD** — two-job GitHub Actions workflow with an opt-in authenticated smoke gate.

---

## Architecture and repository structure

```
Playwright/
├── pages/                       # Page Object Model
│   ├── Common/                 # BasePage, HeaderPage, NavigationPage
│   ├── authentication/         # LoginPage
│   ├── dashboard/  profile/  user-management/  asset-management/
│   ├── inventory/              # InventoryPage + TechnicalAsset/SoftwareLicense/InfrastructureAsset pages
│   └── ...                     # one POM per module (placeholder POMs exist where specs are empty)
├── tests/
│   ├── authentication/         # auth.setup.js (login → auth/auth.json), login.spec.js, logout.spec.js
│   ├── dashboard/  profile/  user-management/  asset-management/   # active specs
│   ├── inventory/              # technical-asset, software-license, infrastructure-asset,
│   │   └── technical-asset-selfheal-pilot.spec.js   # the self-healing pilot (@selfheal-pilot)
│   ├── self-heal/              # isolated self-healing utility tests (dedicated config)
│   │   ├── self-heal.spec.js                          # 13 passing local-DOM tests
│   │   ├── self-heal-failure-attachment.spec.js       # 1 INTENTIONALLY failing test
│   │   └── self-heal.config.js                        # isolated runner config (no app, no auth)
│   └── (11 zero-byte placeholder specs — see below)
├── fixtures/
│   ├── appFixtures.js          # page-object fixtures (used by application specs)
│   ├── test-data.js            # testData fixture (composes appFixtures)
│   └── selfHeal.js            # selfHeal + recoveryLogger fixtures (compose appFixtures)
├── utils/
│   ├── helpers.js              # test-data loading, buildRecord, uniqueValue, combobox selection
│   └── selfHeal.js            # deterministic self-healing: resolve / act / healAndAct / recovery logger
├── config/
│   ├── environments.js         # qa environment (only wired one) + TEST_ENV/BASE_URL handling
│   ├── credentials.js          # env-var-only credential access (deferred validation)
│   └── qa/staging/production.config.js   # qa is inlined in environments.js; the others are 0 bytes
├── constants/urls.js           # application URLs
├── test-data/                  # *.json data files + two test-case libraries (*.md)
├── docs/                       # FRAMEWORK_DESIGN, TEST_STRATEGY, TEST_SCENARIOS, CODING_STANDARDS,
│   │                           # e2e-compatibility-audit, phase-1-verification-summary
├── .claude/skills/             # five Claude Code project skills (playwright-testing, page-object-model, …)
├── .github/workflows/playwright.yml
├── auth/auth.json              # gitignored storage-state artifact (written by the setup project)
├── playwright.config.js
├── eslint.config.js
└── CLAUDE.md
```

Notes on what is **not** part of the framework: `*/dist/*.dev.js` compiled files and `dist/` are gitignored local build artifacts; `fixtures/authFixtures.js`, `fixtures/testFixtures.js`, `utils/commonUtils.js`, `utils/testDataUtils.js`, `utils/waitUtils.js`, `constants/messages.js`, `constants/testConstants.js` and the three env config files above are **0-byte legacy placeholders** — do not import them.

---

## Test organization and Inventory coverage

**Verified discovery (2026-11-03, `npx playwright test --list`):** 364 tests in 11 files under the root config. Per-project counts are equal for chromium/firefox/webkit: `setup` 1, `login` 20, `logout` 8, `dashboard` 2, `profile` 2, `inventory` 43, `user-management` 40, `asset-management` 13.

| Module directory | Status | Notes |
|---|---|---|
| `authentication` (login/logout) | Active | 28 tests; 2 `@smoke`; logout covers session invalidation across tabs |
| `dashboard` | Active | 2 tests; 1 `@smoke` |
| `profile` | Active | 2 tests |
| `inventory/technical-asset` | Active | Table, filters, search, pagination, view/edit/history, Add-Asset form + data-creating "add valid asset" test, validation negatives, bulk-upload form; 1 `@smoke` |
| `inventory/software-license` | Active | Largest spec (18.8 KB); 1 `@smoke` |
| `inventory/infrastructure-asset` | Active | 13 tests; 1 `@smoke` |
| `inventory/technical-asset-selfheal-pilot` | Active (pilot) | 1 test, tag `@selfheal-pilot`; **creates a QA record on success** — run only with approval (§Running the pilot) |
| `user-management` | Active | 40 tests |
| `asset-management` | Active | 13 tests |
| `tests/inventory/inventory.spec.js` | Empty (previously implemented, split into module specs during a refactor; recoverable from git history — restoration not recommended) | 0 bytes |
| `compliance`, `configurations`, `employee-support`, `hr-requests`, `incident-reports`, `purchase-module`, `request-approvals`, `request-tracker`, `role-management`, `vault` | **Empty placeholders** | 0 bytes; specs never implemented. Placeholder POMs exist for each. (Live observation 2026-10-30: most of these modules exist in the QA UI; `vault` does not.) |

Test-case libraries in `test-data/` (`inventory-test-cases.md`, `technical-assets-search-filter-tests.md`) document planned scenarios; implemented coverage is the table above.

**What runs where:** every project in `playwright.config.js` depends on the `setup` project and/or uses `auth/auth.json` storage state, so **all application tests access the live Inventory app**. The only fully isolated (no-app, no-auth, no-network) tests are the two files under `tests/self-heal/`, run with the dedicated config in §Running the isolated self-healing tests.

---

## Self-healing design and safety guarantees

The deterministic self-healing capability lives in `utils/selfHeal.js` (+ `fixtures/selfHeal.js`) and is **opt-in** — application specs that do not import the `selfHeal` fixture are unaffected.

Guarantees (implemented and verified in the isolated DOM suite):

1. **Only explicitly supplied fallback locators are ever tried**, in caller-defined order. No fuzzy matching, no automatic selector generation, no AI-based locator repair — none of these exist in the codebase.
2. **Every candidate is validated** before use: exactly one element (ambiguity is rejected, never auto-resolved), visible, and enabled.
3. **A business action executes at most once.** A timed-out click may already have reached the application, so actions are never blindly retried.
4. **A successful click is not a successful business operation.** When a postcondition is supplied, only a *verified* postcondition (a caller-defined observable business outcome) confirms success; an action error is reported as verified only when the postcondition confirms the state, otherwise it fails.
5. **Recovery decisions are recorded** as structured JSON (`self-heal-recovery/v1`) — resolution attempts, selected candidate, action outcome, postcondition result, original errors preserved as causes.
6. **Records attach to the test automatically** on fixture teardown, on passing **and** failing tests, so failure diagnostics survive into the HTML report.
7. **Non-locator errors are ineligible** for recovery (falling back would mask a genuine defect); they are preserved and rethrown.
8. **Per-test isolation** — one recovery logger per test; no module-level mutable state; verified under a multi-worker run.

**Maturity (verified, 2026-11-03):**

| Item | Status |
|---|---|
| `utils/selfHeal.js` resolve/act/healAndAct semantics, rejection paths, error preservation | Verified — 13 passing isolated DOM tests |
| Recovery attachment on passing tests (visible in HTML report with full record JSON) | Verified by execution |
| Recovery attachment retention on **failed** tests | Verified by execution (intentionally-failing self-heal test) |
| Technical Assets pilot (`@selfheal-pilot`) | Implemented; postcondition race fixed in source; **live pass NOT yet verified** |
| Self-heal coverage in CI | Not configured (the dedicated self-heal suite is not part of the GitHub workflow) |

---

## Prerequisites

- **Node.js:** v18+ (v24.18.0 in active use); CommonJS project.
- **npm** with `npm install` (single test-framework dependency: `@playwright/test` ^1.62.1, plus ESLint, Allure reporter, and small dev utilities — see `package.json`).
- **Browser binaries:** `npx playwright install --with-deps` (CI installs Chromium only).
- **QA application access** (for application tests only): credentials via environment variables (next section). Isolated self-healing tests need **no** application access.

## Installation and setup

```bash
git clone https://github.com/Abilash67/Inventory_PlaywrightAutomation.git
cd Inventory_PlaywrightAutomation
npm install
npx playwright install --with-deps      # all browsers; CI installs chromium only
```

---

## Environment variables and authentication

| Variable | Description | Default |
|---|---|---|
| `TEST_ENV` | Environment name; currently only `qa` is wired | `qa` |
| `BASE_URL` | Override the base URL | QA host |
| `TEST_USER_EMAIL` / `TEST_USER_PASSWORD` | QA login credentials (required for `setup` and every authenticated project) | — (must be supplied; missing values fail at first use, with a clear error) |
| `HEADLESS` | `"true"` for headless; **unset means headed** | headed |
| `CI` | 2 retries + forbids `test.only` | unset → 1 retry locally |

**How credentials flow (verified):** `config/credentials.js` reads the two variables from `process.env` **only** (deferred access, so test discovery works without credentials). The obsolete `test-data/loginData.json` fallback was removed after its QA credentials leaked in public history; that file is untracked and gitignored — never use it. Supply credentials via a secure channel (session environment variables or gitignored local files) and never commit them.

**Authentication setup**

```bash
# Regenerates auth/auth.json (gitignored). Requires the two env vars and live app access.
npx playwright test --project=setup
```

Practical limitation: the QA application's access token has a **~1 hour lifetime**. Run `setup` shortly before authenticated test runs. Within the longer refresh-token window the SPA can restore the session on page load (observed 2026-11-03), but that recovery is client-side and not guaranteed for storage-state replay — when in doubt, re-run setup.

### GitHub Actions secrets & variables

The `smoke-chromium` CI job is opt-in and requires two repository **secrets** plus one repository **variable** (Settings → Secrets and variables → Actions):

| Name | Type | Purpose |
|---|---|---|
| `TEST_USER_EMAIL` | Secret | QA login email |
| `TEST_USER_PASSWORD` | Secret | QA login password (use the rotated credential) |
| `RUN_AUTHENTICATED_SMOKE` | Variable | Set to `true` to enable the job; GitHub does not expose `secrets` in job-level `if` conditions, so a `vars` switch gates it. Repository variables are also withheld from fork pull requests. |

When the variable is off (or the event is a fork PR), the job is **skipped**, not failed — it is never reported as a passing smoke test. The `framework-only` job (lint, discovery, config sanity) always runs.

---

## Running tests safely

Label the command type before running. **Data-creating commands are marked.**

### Safe, application-free (local DOM / offline)

```bash
# Isolated self-healing utility suite (no app, no auth, no network)
npx playwright test -c tests/self-heal/self-heal.config.js self-heal.spec.js     # 13 passing tests

# The failure-attachment test is INTENTIONALLY failing (exit code 1 is the expected outcome;
# it proves recovery JSON is retained on failed tests — inspect the HTML report):
npx playwright test -c tests/self-heal/self-heal.config.js self-heal-failure-attachment.spec.js

# Running the whole dedicated config WITHOUT a file filter reports 1 expected failure
# (13 passed + the intentionally failing test) — that is by design, not breakage.

# Lint
npx eslint .

# Discovery only (no browser launch, no credentials needed)
npx playwright test --list
```

### Live application (requires credentials + running `npx playwright test --project=setup`)

```bash
npm test                                              # all projects — live, long
npm run test:authentication                           # tests/authentication (live; includes setup)
npm run test:inventory   # note: runs tests/inventory/technical-asset.spec.js ONLY, not the whole module
npx playwright test tests/inventory/technical-asset.spec.js

# Chromium smoke tests (same four projects CI selects; @smoke tag)
npx playwright test --project=inventory --project=login --project=dashboard --project=logout --grep "@smoke"

npm run test:headed    # any of the above with a visible browser
npm run codegen        # codegen against the QA login page (network access to the app required)
```

**⚠️ Data-changing tests (do not run casually):**
- `tests/inventory/technical-asset.spec.js` contains *"adds a valid Technical Asset…"* — it **creates a QA asset record** on success.
- The self-heal pilot below **creates one identified QA record per passing run**. It is **gated**: the whole suite is skipped unless `RUN_SELFHEAL_PILOT=true` is set, so a bare `npx playwright test` / `npm test` — and the CI `@smoke` run — never executes it. See the section below.

### Running the Technical Assets self-healing pilot (approval required)

Prerequisites: credentials set in the session, `npx playwright test --project=setup` executed within the ~1h token window.

Set the approval flag and select the pilot by its tag:

```bash
RUN_SELFHEAL_PILOT=true npx playwright test --project=inventory --grep "@selfheal-pilot"
```

(PowerShell: set `$env:RUN_SELFHEAL_PILOT = "true"` first, then run the `npx` command.) Without the flag the suite is **skipped**, so this is the only path that can create a record.

Expected: the pilot opens the Add-Asset form (existing POM), fills the `newAssetTemplate` data with a **unique model value** (`utils/helpers.js` `uniqueValue`), captures the auto-generated asset code, clicks the single verified "Add" submit control **through `selfHeal.healAndAct` with no fallbacks**, then verifies the business postcondition (dialog closed **and** the new row visible by generated code via the app's settled search). Both the model value and the generated code are recorded as `testInfo` annotations so any created record is identifiable.

**Data safety:** at most one Add submission per run (the utility never retries a submitted action); a pre-submit duplicate guard skips the test if the run's unique model value already exists; **no automatic deletion or cleanup** — created records must be cleaned up manually by QA using the annotated identifiers.

---

## Running the isolated self-healing tests

Covered in §Running tests safely (safe block). Reports: console `list` reporter + HTML at `playwright-report/self-heal/` (a self-heal-specific folder; it never overwrites the framework's default `playwright-report/index.html`). Recovery JSON appears as the `"self-heal: recovery report"` attachment on each test.

---

## Reports and debugging

- **HTML report:** generated at `playwright-report/` on every root-config run. `npm run report` opens it (`playwright show-report`).
- **List reporter:** console output for every run.
- **Allure:** `allure-playwright` writes results to `allure-results/`; view with the external Allure CLI (`npx allure generate allure-results --clean` then `npx allure open`) — the CLI is not installed by this repo.
- **Failure artifacts** (root config, per test): screenshot `only-on-failure`, video `retain-on-failure`, trace `retain-on-failure` (view with `npx playwright show-trace test-results/<…>/trace.zip`), plus Playwright's error-context snapshot. Artifacts land in gitignored `test-results/`.
- **Self-heal diagnostics:** on any test using the `selfHeal` fixture, a JSON recovery report (`schema: self-heal-recovery/v1`) is attached to the test on both success and failure paths — inspect it in the HTML report for resolution attempts, selected candidate, action outcome, postcondition result, and preserved original errors.
- Triage guidance: start from `test-results/<test>/error-context.md`, screenshot, and `trace.zip` before proposing a fix (see the `test-debugging` project skill under `.claude/skills/`).

---

## CI/CD workflow

`.github/workflows/playwright.yml` (triggers: push/PR to `main`, `master`, `development`):

| Job | Behavior | Requirements |
|---|---|---|
| `framework-only` | `npm ci`, ESLint, `npx playwright test --list`, config sanity check (setup project present) | None — no app access, no credentials. Runs on every push/PR |
| `smoke-chromium` | Installs Chromium, runs `--project=inventory --project=login --project=dashboard --project=logout --grep "@smoke" --retries=1`, uploads `playwright-report/` (always) and `test-results/` (on failure) as 30-day artifacts | Gated by `vars.RUN_AUTHENTICATED_SMOKE == "true"` + fork guard; requires the two repository secrets. **Skipped, never failed, when off.** |

Limitations: the authenticated job has not completed green (secret/variable/password-rotation prerequisites pending), so CI smoke results are **not** currently evidence of application health. The isolated self-heal suite and the pilot are **not** part of any CI job.

---

## Security and test-data considerations

- **Credentials:** environment-only, deferred access in `config/credentials.js`; the leaked `test-data/loginData.json` fallback is removed and gitignored; `auth/auth.json` is gitignored; never commit secrets, reports, or temporary artifacts.
- **Gitignored generated state:** `test-results/`, `playwright-report*`, `blob-report/`, `allure-results/`, `allure-report/`, `screenshots/`, `auth/auth.json`, `.env*`, `coverage/`, `*.log`, `dist/`, `test-data/loginData.json`.
- **Destructive-action protection:** the self-heal utility executes actions once (no blind retries), rejects ambiguous/hidden/disabled candidates, treats non-locator errors as ineligible, and requires a verified postcondition for business success.
- **Test data:** created by the Add-Asset test and the pilot; uniquely-valued and annotated for identification; **no automatic cleanup mechanism exists** — manual QA cleanup is the current policy.

---

## Known limitations

1. **Browser coverage:** only Chromium is runtime-verified; Firefox/WebKit projects are configured but unexercised.
2. **11 zero-byte placeholder spec files** (10 modules + `tests/inventory/inventory.spec.js`), as tabled in §Test organization.
3. **Self-heal pilot not live-verified:** two executed runs failed on an async search-settle race in the postcondition and each created one identified QA record (now flagged for manual cleanup); the corrected postcondition is source-only and awaits an approved live run.
4. **No automatic test-data cleanup** (see §Security and test-data considerations).
5. **Staging/production environments are not wired** (0-byte config files; `TEST_ENV` only accepts `qa`).
6. **Authenticated CI smoke is unproven** (job has never run green — prerequisites pending).
7. QA application quirk: uppercase email variants are rejected at login.
8. No API tests, no visual regression, no performance tests yet (roadmap).

## Validation progress (Inventory – Technical Assets)

The Inventory module's Technical Assets filter flow was **targeted and validated**, not validated as a full suite:

- **What was validated:** the combined-filter test `applies multiple filters simultaneously` (`tests/inventory/technical-asset.spec.js`) — Asset Type, Status, and Location filters applied and asserted together. Reported outcome: **passing (user-reported)**; authentication `setup` runs as part of the command.
- **What was fixed:** the three filter controls are custom React dropdowns, not native `<select>` elements. Their trigger locators target the exact placeholder text, and the shared `selectFromCombobox()` selection logic locates the open items by the `checkbox` ARIA role within the Technical Assets tab (the open-state accessibility snapshot showed items such as `Desktop` exposed as checkboxes, not `option` elements). The native rows-per-page `<select>` behavior is unchanged.
- **Scope:** this validates one Inventory scenario and the filtered-selection path only. The rest of the Inventory module and all other modules are **not** validated by this result.
- **Live revalidation of the Add-Asset dialog (2026-11-03):** trigger opens a menu (Add Asset / Bulk Upload Assets); the dialog has exactly three buttons (Close, Cancel, Add) with a single enabled "Add" submit and no "Save" in this dialog — the basis for the pilot's primary-only design. The `waitForSearchResult()` helper is the app-aware search-settle primitive the pilot postcondition uses.

---

## Roadmap (planned — none of these are implemented)

- [ ] **Expand controlled self-healing from the Technical Assets pilot to selected Inventory workflows** — one approved, explicitly-scoped pilot at a time, with explicit fallbacks and business postconditions.
- [ ] Improve failure classification and diagnostic reporting (including wiring the self-heal suite into CI with artifact retention).
- [ ] Improve test reliability and reduce maintenance effort (populate the placeholder module specs; add controlled test-data creation **and cleanup**).
- [ ] Improve environment-specific configuration (wire staging/production).
- [ ] Introduce **intelligent failure analysis only when justified and approved**.
- [ ] Explore **AI-assisted** analysis, test-case generation, documentation, and CI/CD integration — exploratory only; nothing is implemented in this repository today.
- [ ] Add Jira or other issue-tracker integrations only when explicitly implemented and configured (none exists today).
- [x] Integrate with CI/CD pipelines — two-job workflow exists; authenticated smoke execution is pending: QA password rotation, the two repository secrets, and the `RUN_AUTHENTICATED_SMOKE` variable.

The current **deterministic** self-healing implementation is the intended foundation for any future intelligent capability — a future AI-assisted layer would only ever *propose* fallbacks or classifications; execution, single-action guarantees, postcondition verification, and recovery records remain deterministic and explicit.

---

## Development

```bash
npm run codegen        # generate page objects from the UI (network access to QA required)
npx eslint .           # lint
npx playwright test --list            # discovery (no browser)
```

See `docs/CODING_STANDARDS.md`, `docs/FRAMEWORK_DESIGN.md`, `docs/TEST_STRATEGY.md`, `docs/TEST_SCENARIOS.md`, and `CLAUDE.md`; project-specific Claude Code skills live under `.claude/skills/`.

---

## Browser support

| Browser | Status | Notes |
|---|---|---|
| Chromium | Configured + runtime-verified | Primary test browser (CI installs this one) |
| Firefox | Configured, not yet runtime-verified | `{ force: true }` clicks for cross-browser compatibility |
| WebKit | Configured, not yet runtime-verified | Safari support |

---

## Git workflow

- **Branch:** `development` (current working branch); **main branch:** `main`
- Naming: descriptive commit messages with Co-Author attribution
- Never commit credentials, generated reports, or temporary artifacts

## Contributing

1. Follow the existing Page Object Model structure; reuse fixtures, constants, and test data instead of duplicating selectors.
2. Use stable, user-facing locators; wait for stable/settled results after async operations.
3. Mark critical smoke tests with the `@smoke` tag; only `@smoke`-tagged tests are CI-safe.
4. Self-healing stays opt-in and deterministic: explicit fallbacks only, actions executed once, postcondition-verified outcomes, recovery records attached; never introduce blind retries, fuzzy matching, or auto-generated selectors.
5. Any test that creates application records must use unique, annotated data and must be labeled; it is run only with explicit approval.
6. Run relevant module tests before submitting changes; keep the self-heal intentionally-failing test isolated (file-filtered) as documented.
7. Do not commit credentials, generated reports, or temporary artifacts.

## License

ISC
