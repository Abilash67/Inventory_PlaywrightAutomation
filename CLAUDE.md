# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Playwright/JavaScript end-to-end automation for the Inventory application (https://inventoryqa.techversantinfotech.com).

## Commands

```bash
# Run all tests
npm test

# Run tests in headed mode (visual browser)
npm run test:headed

# Run only Chromium smoke tests (the projects CI selects; @smoke tag)
npx playwright test --project=inventory --project=login --project=dashboard --project=logout --grep "@smoke"

# Run specific test file
npx playwright test tests/authentication/login.spec.js

# Run specific module tests
npm run test:authentication
npm run test:inventory

# Chromium-only execution (full run / smoke run; see Browser Execution Policy)
npm run test:chromium
npm run test:chromium:smoke

# Open HTML report
npm run report

# Generate page object from UI (codegen)
npm run codegen
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| TEST_ENV | Environment: qa, staging, production |
| BASE_URL | Override base URL |
| TEST_USER_EMAIL | Login email |
| TEST_USER_PASSWORD | Login password |
| HEADLESS | Run in headless mode |
| CI | Enables 2 retries, forbids test.only |

### CI

`.github/workflows/playwright.yml` defines two jobs:

- `framework-only` — runs on every push/PR: `npm ci`, ESLint, test discovery, config sanity check. No application access or credentials required.
- `smoke-chromium` — gated by the repository variable `RUN_AUTHENTICATED_SMOKE` (GitHub does not expose the `secrets` context in job-level conditions) and by the fork guard. Runs the four Chromium smoke projects (`inventory`, `login`, `dashboard`, `logout`) with `--grep "@smoke"`. Skipped (never failed) when the switch is off or on fork PRs. Requires the repository secrets `TEST_USER_EMAIL` and `TEST_USER_PASSWORD`, which are withheld from fork pull requests.

Local smoke command: `npx playwright test --project=inventory --project=login --project=dashboard --project=logout --grep "@smoke"`

## Architecture

### Page Object Model (POM)

Tests use the Page Object Model pattern. Each application module has a corresponding page object in `pages/`.

### Test Fixtures

`fixtures/appFixtures.js` provides reusable page objects as fixtures:
- loginPage, dashboardPage, inventoryPage, technicalAssetPage, softwareLicensePage, infrastructureAssetPage

### Playwright Projects

Tests run in dependency order via project configuration:
1. `setup` - Authentication setup, creates auth.json
2. Feature projects (login, dashboard, inventory, etc.) - depend on setup
3. `logout-*` projects - depend on setup

### Browser Execution Policy

- Chromium is the current supported execution target. Use the `test:chromium` and `test:chromium:smoke` npm scripts for execution.
- Firefox and WebKit execution are excluded from the current scope. Their project definitions remain in `playwright.config.js` untouched, for possible future re-enabling.
- Do not introduce cross-browser testing unless the project owner explicitly changes the scope.
- The overall automation priority is complete Inventory module/workflow coverage before detailed test-case expansion.

### Credentials

Credentials are loaded from `config/credentials.js`, which reads `TEST_USER_EMAIL` and `TEST_USER_PASSWORD` from environment variables only. The previous JSON fallback (`test-data/loginData.json`) has been removed and the file is now untracked.

## Key Patterns

### Force Click for Cross-Browser Compatibility

Firefox may timeout on click actions even when elements are visible. Use `{ force: true }`:
```javascript
await this.loginButton.click({ force: true });
```

### Stable Locators

Avoid locators that change based on state (e.g., `input[type="password"]` changes to `text`). Use index-based or semantic locators:
```javascript
// Good - stable position
this.email = page.locator("input").nth(0);

// Avoid - changes on state toggle
this.password = page.locator("input[type="password"]");
```

### Expected Failures

Mark known issues with `test.fixme()` or `test.skip()` to track outstanding bugs.

## Contribution Guidelines

1. Follow the existing Page Object Model structure
2. Reuse fixtures, constants, and test data instead of duplicating selectors
3. Use stable, user-facing locators
4. Wait for stable/settled results after async operations
5. Mark critical smoke tests with `@smoke` tag
6. Run relevant module tests before submitting changes
