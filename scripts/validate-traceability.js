"use strict";

// ============================================================================
// Inventory requirement traceability validator (structural checks only).
//
// Zero dependencies, CommonJS, Node standard library only.
//
// READ-ONLY BY CONSTRUCTION (auditable from this file): the only fs calls in
// this script are fs.readFileSync and fs.existsSync. There are no write,
// mkdir, rename or delete calls anywhere in this file. The validator never
// rewrites the matrix, never adds or removes source annotations, and never
// reconciles a disagreement - any matrix/source mismatch is reported and the
// process exits with code 1.
//
// Authority rule: docs/traceability/inventory-matrix.json is the single
// authoritative requirement mapping. Requirement annotations in the spec
// files are report-facing projections. This script verifies the projections
// against the matrix.
//
// Limitation (stated, not silently claimed): this validator proves
// STRUCTURAL consistency only - declaration partitioning, annotation
// consistency, known requirement IDs, gate representation. It does NOT prove
// that a test's assertions actually demonstrate a requirement; assertion
// quality remains a human QA review responsibility.
//
// Usage:
//   node scripts/validate-traceability.js
//       Full validation (all checks + expected annotation counts).
//   node scripts/validate-traceability.js --integrity-only
//       Foundation (S1) mode: all checks EXCEPT source-annotation
//       consistency (checks 3/4) and the expected annotation-count
//       enforcement, so the validator passes against a source tree that
//       does not carry the annotations yet.
// ============================================================================

const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.resolve(__dirname, "..");
const MATRIX_ABS = path.join(REPO_ROOT, "docs", "traceability", "inventory-matrix.json");

// Checks 3/4 and the expected annotation-count enforcement are disabled in
// --integrity-only mode; every other check runs in both modes.
const FULL = !process.argv.includes("--integrity-only");

const violations = [];

function fail(message) {
  violations.push(message);
}

// ----------------------------------------------------------------------------
// Source parsing (conservative, fail-closed).
//
// A DECLARATION is a top-level `test(` / `test.skip(` call at 0-3 spaces of
// indentation whose FIRST argument is a string literal. This matches every
// declaration form present in the four inventory specs, including the
// multi-line form:
//
//   test(
//     "adds a Technical Asset ... @selfheal-pilot",
//     async (...) => { ... });
//
// In-test CONDITIONAL skips - `test.skip(condition, reason)` at 4+ spaces of
// indentation (software-license.spec.js, pilot spec) - are NOT declarations
// and are excluded by the indentation rule. A top-level test/test.skip call
// whose first argument is not a string literal is reported as an error
// (fail-closed), never silently skipped.
// ----------------------------------------------------------------------------

function parseSpec(absPath, relPath) {
  const src = fs.readFileSync(absPath, "utf8");
  const lines = src.split(/\r?\n/);
  const decls = [];
  const declRe = /^ {0,3}test(\.skip)?\(/;

  for (let i = 0; i < lines.length; i++) {
    if (!declRe.test(lines[i])) continue;

    const kind = lines[i].includes("test.skip(") ? "skipped" : "active";

    // Find the string-literal title: remainder of the declaration line, then
    // up to three subsequent lines (current specs never need more).
    let title = null;
    let candidate = lines[i].slice(lines[i].indexOf("(") + 1);
    for (let ahead = 0; title === null && ahead < 4; ahead++) {
      const m = candidate.match(/^\s*["'`]((?:\\.|[^"\\])*)["'`]/);
      if (m) {
        title = m[1];
        break;
      }
      if (ahead < 3) {
        candidate = lines[i + 1 + ahead] || "";
        if (candidate.trim() !== "" && !/^\s*["'`]/.test(candidate)) {
          fail(
            `UNRECOGNIZED DECLARATION: ${relPath}:${i + 1} - a top-level test/test.skip call does not begin with a string-literal title within the next 3 lines (fail-closed).`
          );
          break;
        }
      }
    }
    if (title === null) continue; // already reported above

    decls.push({
      line: i + 1,
      title,
      kind,
      testKey: `${relPath}::${title}`,
    });
  }

  // Duplicate literal titles within the same spec are rejected (duplicates
  // across different specs are valid - the testKey includes the spec path).
  const seen = new Map();
  for (const d of decls) {
    if (seen.has(d.title)) {
      fail(
        `DUPLICATE TITLE: ${relPath} declares "${d.title}" at lines ${seen.get(d.title)} and ${d.line}. ` +
          "A stable alias is required before this title can be used as a test identity."
      );
    } else {
      seen.set(d.title, d.line);
    }
  }

  // Requirement pushes: testInfo.annotations.push({ type: "requirement",
  // description: "<REQ-ID>" }), single-line or multi-line object literal.
  // Non-requirement annotation types (e.g. the pilot's "selfheal-pilot"
  // healing-record pushes) are intentionally out of scope.
  const pushes = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes("testInfo.annotations.push(")) continue;

    let window = lines[i];
    for (let j = 1; j <= 4; j++) window += "\n" + (lines[i + j] || "");

    const typeM = window.match(/type:\s*["'`]([^"']*)["'`]/);
    if (!typeM || typeM[1] !== "requirement") continue;

    const descM = window.match(/description:\s*["'`]([^"']*)["'`]/);
    if (!descM) {
      fail(
        `UNPARSED ANNOTATION: ${relPath}:${i + 1} - requirement annotation has no parseable description (fail-closed).`
      );
      continue;
    }

    // Associate the push with the innermost enclosing declaration: the last
    // declaration whose starting line precedes this one.
    let owner = -1;
    for (let k = decls.length - 1; k >= 0; k--) {
      if (decls[k].line <= i) {
        owner = k;
        break;
      }
    }
    if (owner === -1) {
      fail(
        `UNASSOCIATED ANNOTATION: ${relPath}:${i + 1} - requirement annotation is not inside any test declaration (fail-closed).`
      );
      continue;
    }
    pushes.push({ declIndex: owner, requirementId: descM[1], line: i + 1 });
  }

  return { decls, pushes };
}

// ----------------------------------------------------------------------------
// Load the matrix (the authoritative side).
// ----------------------------------------------------------------------------

if (!fs.existsSync(MATRIX_ABS)) {
  console.error("FAIL: traceability matrix not found at docs/traceability/inventory-matrix.json.");
  process.exit(1);
}

let matrix;
try {
  matrix = JSON.parse(fs.readFileSync(MATRIX_ABS, "utf8"));
} catch (e) {
  console.error(`FAIL: traceability matrix is not valid JSON: ${e.message}`);
  process.exit(1);
}

const specOrder = matrix.specOrder;
if (!Array.isArray(specOrder) || specOrder.length === 0) {
  fail("MATRIX SHAPE: matrix.specOrder is missing or empty.");
}

// Requirement ID universe: approved + provisional requirement IDs.
const knownReqIds = new Set([
  ...(matrix.requirements || []).map((r) => r.id),
  ...(matrix.provisional || []).map((p) => p.requirementId),
]);

const toConfirmReqIds = new Set(
  (matrix.requirements || []).filter((r) => r.brdStatus === "to-confirm").map((r) => r.id)
);

// The six primary buckets; every declaration must appear in exactly one.
const buckets = [
  { name: "mappings", rows: matrix.mappings || [] },
  { name: "gatedTests", rows: matrix.gatedTests || [] },
  { name: "supportingTests", rows: matrix.supportingTests || [] },
  { name: "skippedTests", rows: matrix.skippedTests || [] },
  { name: "unmappedTests", rows: matrix.unmappedTests || [] },
  { name: "provisional", rows: (matrix.provisional || []).flatMap((p) => p.mappings || []) },
];

const source = specOrder
  .filter(Boolean)
  .map((rel) => {
    const abs = path.join(REPO_ROOT, rel);
    if (!fs.existsSync(abs)) {
      fail(`MISSING SPEC: matrix specOrder lists "${rel}" but the file does not exist.`);
      return { rel, decls: [], pushes: [] };
    }
    return { rel, ...parseSpec(abs, rel) };
  });

const sourceByKey = new Map();
for (const s of source) {
  for (const d of s.decls) sourceByKey.set(d.testKey, { decl: d, spec: s });
}

// Matrix side: every row must carry a testKey that resolves to a source
// declaration (check 7 - stale entries fail here).
const matrixRows = buckets.flatMap((b) => b.rows);
const matrixByKey = new Map();
for (const row of matrixRows) {
  if (typeof row.testKey !== "string" || row.testKey.length === 0) {
    fail(`MATRIX SHAPE: a matrix row (decl ${row.decl}) lacks a testKey.`);
    continue;
  }
  if (matrixByKey.has(row.testKey)) {
    fail(
      `DUPLICATED DECLARATION: ${row.testKey} appears in more than one matrix bucket ` +
        "(each declaration must be assigned to exactly one bucket)."
    );
  }
  matrixByKey.set(row.testKey, row);

  const entry = sourceByKey.get(row.testKey);
  if (!entry) {
    fail(
      `STALE MATRIX ENTRY: ${row.testKey} - the spec file or the literal test title no longer exists in source.`
    );
  } else {
    const bucketOf = buckets.find((b) => b.rows.includes(row));
    if (bucketOf && bucketOf.name === "skippedTests" && entry.decl.kind !== "skipped") {
      fail(
        `KIND MISMATCH: ${row.testKey} is listed under skippedTests but the source declaration is not test.skip().`
      );
    }
  }
}

// Check 1: every source declaration must be present in exactly one bucket.
for (const entry of sourceByKey.values()) {
  if (!matrixByKey.has(entry.decl.testKey)) {
    fail(
      `MISSING FROM MATRIX: ${entry.decl.testKey} - source declaration is not present in any matrix bucket.`
    );
  }
}

// Check 2: no unknown requirement IDs (matrix rows and source pushes alike).
for (const row of matrixRows) {
  for (const id of [
    ...(row.requirementIds || []),
    ...(row.secondaryRequirementIds || []),
    ...(row.intendedRequirementIds || []),
  ]) {
    if (!knownReqIds.has(id)) {
      fail(`UNKNOWN REQUIREMENT ID: "${id}" referenced by ${row.testKey}.`);
    }
  }
}
for (const s of source) {
  for (const p of s.pushes) {
    if (!knownReqIds.has(p.requirementId)) {
      fail(
        `UNKNOWN REQUIREMENT ID: ${s.rel}:${p.line} annotates "${p.requirementId}", which is not defined in the matrix.`
      );
    }
  }
}

// Requirement pushes that live inside a given declaration (line-bounded).
function pushesFor(entry) {
  if (!entry) return [];
  const s = entry.spec;
  const di = s.decls.indexOf(entry.decl);
  const lo = s.decls[di].line;
  const next = s.decls[di + 1];
  const hi = next ? next.line : Number.MAX_SAFE_INTEGER;
  return s.pushes
    .filter((p) => p.line > lo && p.line < hi)
    .map((p) => p.requirementId);
}

function mismatchReport(row, actualIds, expectedIds) {
  const entry = sourceByKey.get(row.testKey);
  const specRel = row.testKey.split("::")[0];
  const lines = [
    "TRACEABILITY MISMATCH (matrix is authoritative)",
    `spec:        ${specRel}`,
    `test:        ${row.testKey.split("::")[1] || row.testKey}`,
    `decl:        ${row.decl}`,
    `expected:    [${[...new Set(expectedIds)].join(", ")}]`,
    `actual:      [${[...new Set(actualIds)].join(", ")}]`,
  ];
  if (entry) lines.push(`location:    ${specRel}:${entry.decl.line}`);
  fail(lines.join("\n"));
}

// Check 5: supporting / skipped / unmapped / provisional rows must carry no
// requirement annotations in source (run in both modes - a stray annotation
// on a demoted test is a regression even before full consistency checking).
for (const row of matrixRows) {
  const bucketOf = buckets.find((b) => b.rows.includes(row));
  const mustBeUnannotated = bucketOf && bucketOf.name !== "mappings" && bucketOf.name !== "gatedTests";
  if (!mustBeUnannotated) continue;
  if (row.annotated !== false) {
    fail(
      `MATRIX SHAPE: ${row.testKey} is in bucket "${bucketOf.name}" and must carry annotated: false.`
    );
  }
  const entry = sourceByKey.get(row.testKey);
  const actual = pushesFor(entry);
  if (actual.length > 0) {
    mismatchReport(row, actual, []);
  }
}

// Checks 3 + 4 (full mode only): matrix <-> source annotation consistency.
// The matrix is authoritative; disagreements are reported (never
// auto-reconciled) and fail the run.
if (FULL) {
  // Check 3: every annotated matrix row must have all expected pushes present.
  for (const row of buckets[0].rows.concat(buckets[1].rows)) {
    if (row.annotated !== true) continue;
    const expected = row.requirementIds || [];
    const actual = pushesFor(sourceByKey.get(row.testKey));
    if (expected.some((id) => !actual.includes(id))) {
      mismatchReport(row, actual, expected);
    }
  }
  // Check 4: no source requirement push may exist outside an annotated
  // matrix row, and no push may reference a requirement the matrix did not
  // expect for that declaration.
  for (const s of source) {
    for (const d of s.decls) {
      const entry = sourceByKey.get(d.testKey);
      const actual = pushesFor(entry);
      if (actual.length === 0) continue;
      const row = matrixByKey.get(d.testKey);
      if (!row) {
        fail(
          `UNEXPECTED ANNOTATION: ${d.testKey} has requirement annotations in source but no matrix row exists for it (matrix is authoritative).`
        );
        continue;
      }
      if (row.annotated !== true) {
        mismatchReport(row, actual, []);
        continue;
      }
      const expected = row.requirementIds || [];
      const unexpected = actual.filter((id) => !expected.includes(id));
      if (unexpected.length > 0 || actual.length !== expected.length) {
        mismatchReport(row, actual, expected);
      }
    }
  }
}

// Check 6: To-Confirm requirements (e.g. PR-INV-06) stay isolated to the
// provisional bucket - never annotated in source, never in mappings/gated.
for (const id of toConfirmReqIds) {
  for (const s of source) {
    for (const p of s.pushes) {
      if (p.requirementId === id) {
        fail(
          `TO-CONFIRM ANNOTATION: ${s.rel}:${p.line} annotates ${id}, which has brdStatus "to-confirm". ` +
            "It may only appear under the matrix provisional section, never as requirement coverage."
        );
      }
    }
  }
  for (const row of buckets[0].rows.concat(buckets[1].rows)) {
    if ((row.requirementIds || []).includes(id)) {
      fail(
        `TO-CONFIRM MAPPING: ${row.testKey} lists ${id} in requirementIds; To-Confirm requirements have no approved coverage ` +
          "(promote only after the related business clarification is resolved)."
      );
    }
  }
}

// Check 8: the self-heal pilot must remain gated with the exact gate
// implementation, and its matrix record must say so.
const pilotRel = "tests/inventory/technical-asset-selfheal-pilot.spec.js";
const pilotSrcPath = path.join(REPO_ROOT, pilotRel);
if (fs.existsSync(pilotSrcPath)) {
  const pilotSrc = fs.readFileSync(pilotSrcPath, "utf8");
  if (!pilotSrc.includes('process.env.RUN_SELFHEAL_PILOT === "true"')) {
    fail(
      `PILOT GATE: ${pilotRel} no longer evaluates process.env.RUN_SELFHEAL_PILOT === "true" - ` +
        "the deterministic module-load gate must not be altered by traceability work."
    );
  }
  if (!pilotSrc.includes("PILOT_AUTHORIZED ? test.describe : test.describe.skip")) {
    fail(
      `PILOT GATE: ${pilotRel} no longer selects the suite registrar at module load ` +
        "(PILOT_AUTHORIZED ? test.describe : test.describe.skip) - default-skipped behaviour must be preserved."
    );
  }
}
const gatedRows = buckets[1].rows;
if (gatedRows.length !== 1) {
  fail(`PILOT RECORD: matrix.gatedTests must contain exactly one row; found ${gatedRows.length}.`);
} else {
  const g = gatedRows[0];
  if (g.regressionEvidence !== false) {
    fail("PILOT RECORD: the gated pilot row must have regressionEvidence: false (it is not ordinary regression execution evidence).");
  }
  if (g.executionState !== "gated") {
    fail('PILOT RECORD: the gated pilot row must have executionState: "gated".');
  }
  if (!String(g.gate || "").includes("RUN_SELFHEAL_PILOT")) {
    fail("PILOT RECORD: the gated pilot row must record the RUN_SELFHEAL_PILOT gate.");
  }
  if (!g.testKey.startsWith(pilotRel + "::")) {
    fail("PILOT RECORD: the gated row testKey must point at the pilot spec.");
  } else if (!sourceByKey.has(g.testKey)) {
    fail("PILOT RECORD: the gated row testKey does not resolve to a source declaration in the pilot spec.");
  }
}

// Check 10: PR-INV-04 must retain the explicit Remove gap, marked
// not-covered / needs-clarification, linked to BC-03.
const req04 = (matrix.requirements || []).find((r) => r.id === "PR-INV-04");
if (!req04) {
  fail("PR-INV-04 GAP: requirement PR-INV-04 is missing from the matrix.");
} else {
  const removeGap = (req04.gaps || []).find((g) => g.aspect === "remove");
  if (!removeGap) {
    fail("PR-INV-04 REMOVE GAP: the explicit 'remove' gap row is missing (it must remain Not Covered, never silently dropped).");
  } else if (
    removeGap.status !== "not-covered" ||
    removeGap.expectedBehaviour !== "needs-clarification" ||
    !(removeGap.dependsOn || []).includes("BC-03")
  ) {
    fail(
      "PR-INV-04 REMOVE GAP: the 'remove' gap must be status 'not-covered', expectedBehaviour 'needs-clarification', and linked to BC-03."
    );
  }
}

// Expected annotation-count enforcement (full mode only).
if (FULL) {
  const expected = matrix.expectedAnnotations;
  if (!expected) {
    fail("EXPECTED COUNTS: matrix.expectedAnnotations is missing.");
  } else {
    const perSpec = {};
    const declsWithPushes = new Map();
    let totalPushes = 0;
    let direct = 0;
    let partial = 0;
    for (const s of source) {
      let specPushes = 0;
      for (const d of s.decls) {
        const mine = pushesFor(sourceByKey.get(d.testKey));
        declsWithPushes.set(d.testKey, mine.length);
        for (const id of mine) {
          specPushes++;
          totalPushes++;
          const row = matrixByKey.get(d.testKey);
          const strength =
            (row && row.strengthByRequirement && row.strengthByRequirement[id]) ||
            (row && row.strength) ||
            "";
          if (String(strength).startsWith("direct")) direct++;
          else if (String(strength) === "partial" || strength === "mixed") partial++;
          else {
            fail(
              `EVIDENCE STRENGTH: push for ${d.testKey} -> ${id} has no resolvable direct/partial strength in the matrix.`
            );
          }
        }
      }
      perSpec[s.rel] = specPushes;
    }
    const annotatedDecls = [...declsWithPushes.values()].filter((n) => n > 0).length;
    if (annotatedDecls !== expected.annotatedDeclarations) {
      fail(
        `EXPECTED COUNTS: annotated declarations = ${annotatedDecls}, matrix expects ${expected.annotatedDeclarations}.`
      );
    }
    if (totalPushes !== expected.totalPushes) {
      fail(`EXPECTED COUNTS: total requirement pushes = ${totalPushes}, matrix expects ${expected.totalPushes}.`);
    }
    for (const [spec, count] of Object.entries(expected.pushesBySpec || {})) {
      if ((perSpec[spec] || 0) !== count) {
        fail(`EXPECTED COUNTS: ${spec} pushes = ${perSpec[spec] || 0}, matrix expects ${count}.`);
      }
    }
    if (direct !== expected.directPushes) {
      fail(`EXPECTED COUNTS: direct pushes = ${direct}, matrix expects ${expected.directPushes}.`);
    }
    if (partial !== expected.partialPushes) {
      fail(`EXPECTED COUNTS: partial pushes = ${partial}, matrix expects ${expected.partialPushes}.`);
    }
    const multi = [...declsWithPushes.entries()].filter(([, n]) => n > 1).map(([k]) => k);
    const expectedMulti = (expected.multiAnnotationDeclarations || [])
      .map((decl) => {
        const row = matrixRows.find((r) => r.decl === decl);
        return row ? row.testKey : null;
      })
      .filter(Boolean);
    const multiSet = new Set(multi);
    if (expectedMulti.length !== multiSet.size || expectedMulti.some((k) => !multiSet.has(k))) {
      fail(
        `EXPECTED COUNTS: multi-annotation declarations = [${[...multiSet].join(", ")}], ` +
          `matrix expects [${expectedMulti.join(", ")}].`
      );
    }
    // Approved partition sizes (16/1/19/2/3/2 = 43 declarations).
    const partitionExpect = {
      mappings: 16,
      gatedTests: 1,
      supportingTests: 19,
      skippedTests: 2,
      unmappedTests: 3,
      provisional: 2,
    };
    for (const b of buckets) {
      if (b.rows.length !== partitionExpect[b.name]) {
        fail(`PARTITION SIZE: matrix.${b.name} has ${b.rows.length} rows; expected ${partitionExpect[b.name]}.`);
      }
    }
  }
}

// ----------------------------------------------------------------------------
// Result.
// ----------------------------------------------------------------------------

if (violations.length > 0) {
  console.error(
    `traceability validation FAILED (${violations.length} violation${violations.length === 1 ? "" : "s"}) ` +
      `in ${FULL ? "full (S3)" : "integrity-only (S1)"} mode:`
  );
  for (const v of violations) {
    console.error(`\n${v}`);
  }
  console.error(
    "\nMatrix is authoritative and no source file was touched - fix the flagged side(s) and re-run."
  );
  process.exit(1);
}

const totalDecls = source.reduce((n, s) => n + s.decls.length, 0);
const totalPushes = source.reduce((n, s) => n + s.pushes.length, 0);
console.log(
  `traceability validation OK (${FULL ? "full (S3)" : "integrity-only (S1)"} mode): ` +
    `${totalDecls} declarations parsed, ${matrixRows.length} matrix rows, ${totalPushes} requirement pushes in source. ` +
    "Structural consistency verified; assertion quality remains a human QA review responsibility."
);
process.exit(0);
