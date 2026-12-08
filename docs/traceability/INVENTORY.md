# Inventory (MOD-004) Requirement Traceability

> **Baseline:** commit `9b8de8c` · **Source of truth:** [inventory-matrix.json](./inventory-matrix.json)
> **Test identity:** `specPath::literalTestTitle` · **Validator:** `node scripts/validate-traceability.js`

This document is the **human-readable projection** of the machine-readable matrix. The
matrix is the single authoritative mapping; this document never overrides it. If the two
disagree, the traceability validator fails and nothing is auto-reconciled.

## Annotation policy

- Source `testInfo.annotations.push({ type: "requirement", ... })` entries are **report-facing
  projections** of the matrix.
- They exist so the Playwright HTML/Allure reports carry a stable `Requirement` tag per
  execution, which supports historical comparison and CI failure investigation.
- The matrix decides which declarations carry annotations and which requirement IDs they
  carry. A matrix/source mismatch is a validation failure, not a reconciliation.
- Non-`requirement` annotation types (for example the pilot's `selfheal-pilot` record) are
  ignored by the validator; only `type: "requirement"` entries are projected and checked.

## Requirement register (BRD §10.3)

| ID | Wording (BRD) | BRD status | Coverage |
|----|---------------|------------|----------|
| PR-INV-01 | Authorised users shall be able to access Technical Assets. | Baseline | Partially covered |
| PR-INV-02 | Authorised users shall be able to access Software Licenses. | Baseline | Partially covered |
| PR-INV-03 | Authorised users shall be able to access Infrastructure Assets. | Baseline | Partially covered |
| PR-INV-04 | Inventory records shall support actions (add, view, edit, remove) permitted for the logged-in user. | Baseline | Partially covered |
| PR-INV-05 | Search, filtering and record actions shall operate on expected inventory records. | Baseline | Partially covered |
| PR-INV-06 | Software licence expiry information shall be displayed and expired licences shall be identifiable. | **To confirm** | No approved coverage |

## Coverage gaps by requirement

- **PR-INV-01 / 02 / 03** — the `role-permitted` aspect of each access requirement is
  **uncovered**; expected behaviour is `needs-clarification` and depends on **BC-01**.
- **PR-INV-04** —
  - `remove` — **Not covered** (asset lifecycle unresolved; retained, not dropped) → **BC-03**.
  - `edit-persist-technical-assets` — Not covered.
  - `edit-persist-infrastructure-assets` — **Covered** by #42 (the test creates its own record and
    re-asserts the changed remarks value); first execution still pending (authentication blocked).
  - `edit-value-reassertion` — **Partial**: #27 proves the record is reachable after saving but
    does not re-assert the changed remarks value.
  - `add-software-licenses` — No current evidence (skipped #26: the application does not
    reliably expose the generated license key).
  - `role-permitted` — Uncovered → **BC-01**.
- **PR-INV-05** —
  - `filtering-software-licenses` — **Partial**: first-row-only assertions (#17, #33), not
    all-row correctness.
  - `filtering-infrastructure-assets` — **Absent**.
  - `sorting-and-pagination` — **Out of the requirement wording**: the requirement names only
    "search, filtering and record actions." Sorting (#22) and pagination (#5, #6, #19, #38) are
    therefore recorded as **supporting** tests, promotable only if the business confirms scope.
- **PR-INV-06** — **To confirm**.
  - `approval` — Not received → **BC-02**.
  - `expired-identifiable` — **Vacuous**: #34/#35 pass without positive expired-record evidence
    when no expired data exists; no seeded expired data.

## Gated tests

| # | Test | Tag | Gate | Requirement |
|---|------|-----|------|-------------|
| 43 | adds a Technical Asset through the self-healed Add submit control | `@selfheal-pilot` | `RUN_SELFHEAL_PILOT=true` (strict `=== "true"` at module load) | PR-INV-04 |

Gate notes:
- Authorisation is evaluated **only** by `process.env.RUN_SELFHEAL_PILOT === "true"`.
  `"TRUE"`, `"True"`, `"1"`, empty or unset all leave the suite skipped.
- The `@selfheal-pilot` tag is a **selector only, never an authorisation**. The suite registrar
  selects `test.describe.skip` by default, so when the flag is absent neither the test nor any
  `beforeEach` hook runs.
- When enabled it **creates 1 real QA asset per passing run** with **no cleanup**; the created
  record is identifiable by the run/worker-unique model value pushed to the report.

## Skipped tests

| # | Test | Intended requirement | Skip reason |
|---|------|----------------------|-------------|
| 26 | adds a valid software license and verifies persistence | PR-INV-04 | NOSONAR S1607 — the application closes the dialog after creation but does not reliably expose the generated license key, so persistence cannot be asserted. Retained as metadata; no requirement annotation. |
| 30 | rejects a duplicate license key | PR-INV-04 | NOSONAR S1607 — an existing license key is not reliably exposed, preventing a deterministic duplicate-key case; the test also carries an internal conditional `test.skip` when the key is unavailable. Retained as metadata; no requirement annotation. |

## Unmapped tests

| # | Test | Why unmapped |
|---|------|--------------|
| 16 | verifies the bulk upload template link and accepts an Excel file | Bulk upload (template link + file acceptance, no submit) is outside PR-INV-01..06; the bulk-upload requirement scope is **To Confirm**. |
| 24 | supports keyboard tab navigation through the Add License dialog | Keyboard focus containment; accessibility behaviour, not a BRD Inventory requirement. |
| 25 | maintains visible layout across mobile, tablet, and desktop viewports | Responsive layout across viewports; not a BRD Inventory requirement. |

## Provisional requirement

| Requirement | BRD status | Note |
|-------------|-----------|------|
| PR-INV-06 | to-confirm | Mappings exist (#34 expired license records when available; #35 non-expired when available) plus secondary aspects (#17 expiry-column-displayed, #20 expiry-detail-displayed, #32 expiry-field-exercised). Treated as provisional; no approved coverage until **BC-02** is resolved. |

## Business-clarification register

| ID | Topic | Affects | Status |
|----|-------|---------|--------|
| BC-01 | Role-permission matrix and undefined role names | PR-INV-01.role-permitted, PR-INV-02.role-permitted, PR-INV-03.role-permitted, PR-INV-04.role-permitted | open |
| BC-02 | PR-INV-06 licence expiry approval and definition of "expired" | PR-INV-06 | open |
| BC-03 | Remove/decommission lifecycle behaviour | PR-INV-04.remove | open |
| BC-04 | Intendedness of observed validation rules | decl:13, decl:14, decl:29 | open |

These are **open questions, not approved business rules.** Expected behaviour is deliberately left
`needs-clarification` until the Product owner confirms; nothing in this document converts observed
implementation behaviour into an approved requirement.

## Mapped declarations (requirement evidence)

16 declarations carry `requirement` annotations (18 annotation pushes; declaration #17 carries
two). Every declaration maps to exactly one matrix row; the validator enforces this.

| # | Declaration | Requirement | Secondary | Strength | Record side effect |
|---|-------------|-------------|-----------|----------|--------------------|
| 1 | displays the Technical Assets table @smoke | PR-INV-01 | — | direct | none |
| 2 | applies multiple filters simultaneously | PR-INV-05 | — | direct | none |
| 3 | displays no results for a non-matching search | PR-INV-05 | — | direct | none |
| 4 | clears search and restores the table | PR-INV-05 | — | direct | none |
| 7 | opens asset details, edit form, and history | PR-INV-04 | — | direct | none |
| 9 | adds a valid Technical Asset and verifies the created record | PR-INV-04 | — | direct | creates-1-record |
| 17 | displays and filters the Software Licenses table @smoke | PR-INV-02 | PR-INV-05 | direct | none |
| 18 | searches licenses and shows no matching record for invalid input | PR-INV-05 | — | direct | none |
| 20 | opens license details and edit form | PR-INV-04 | — | direct | none |
| 23 | shows empty state when search yields no results | PR-INV-05 | — | direct | none |
| 27 | edits a software license and verifies persistence | PR-INV-04 | — | partial | modifies-record |
| 33 | verifies active license records | PR-INV-05 | — | direct | none |
| 37 | displays the Infrastructure Assets table and pagination state @smoke | PR-INV-03 | — | direct | none |
| 39 | opens infrastructure asset details and edit form | PR-INV-04 | — | direct | none |
| 41 | adds a valid infrastructure asset and verifies the created record | PR-INV-04 | — | direct | creates-1-record |
| 42 | edits an infrastructure asset and verifies persistence | PR-INV-04 | — | direct | creates-1-record |
| 43 | adds a Technical Asset through the self-healed Add submit control @selfheal-pilot | PR-INV-04 | — | direct | creates-1-record (gated) |

## Supporting tests (not requirement evidence)

19 declarations exercise behaviour that is **not** asserted by any PR-INV requirement —
sorting/pagination, UI affordances, form open/cancel flows, inferred validation rules, and the
three unmapped cases above. They remain valuable coverage but are deliberately **not** promoted
to requirement evidence. Representative behaviour classes: pagination controls, sort order,
form open/cancel, keyboard navigation, responsive layout, empty-state rendering.

## Annotation counts (expected)

- **Annotated declarations:** 17 of 43
- **Total pushes:** 18 (direct 12 · partial 6)
- **Per spec:** `technical-asset.spec.js` 6 · `software-license.spec.js` 7 · `infrastructure-asset.spec.js` 4 · `technical-asset-selfheal-pilot.spec.js` 1
- **Multi-annotation declaration:** #17 (PR-INV-02 + PR-INV-05)

## Validation

```bash
# CI gate (framework-only job; no application access, no credentials, no browser install)
node scripts/validate-traceability.js

# Integrity-only (S1 stage: parse + structure, before source annotations exist)
node scripts/validate-traceability.js --integrity-only
```

The validator is zero-dependency and **structurally read-only** (only `readFileSync` /
`existsSync`; no write calls). A matrix/source disagreement exits `1` with a structured
report and is never auto-reconciled. Structural consistency is a machine property; **assertion
quality remains a human QA review responsibility.**

## Provenance

- Requirement wording, BRD status, and gap aspects: read-only extraction from
  `Inventory_Management_BRD_v1.docx` (§10.3).
- Module inventory (15 modules, MOD-001..MOD-015; 11 roles): `Inventory-App-QA-Automation-Plan.pdf`.
- Declaration counts and annotation insertion: static, anchored source inspection of the four
  Inventory specs (no Playwright discovery, no test execution).
- Self-heal pilot gate and healing-record semantics: `tests/inventory/technical-asset-selfheal-pilot.spec.js` and `utils/selfHeal.js`.
