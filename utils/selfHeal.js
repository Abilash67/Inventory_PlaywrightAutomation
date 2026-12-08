// Deterministic self-healing foundation (Phase 1).
//
// This module provides opt-in locator recovery for the Inventory framework:
// a locator is only resolved through an explicitly supplied fallback list,
// and every candidate is validated as unique, visible, and enabled before any
// action is executed. Recovery is fully deterministic: no text similarity,
// no auto-generated selectors, no arbitrary element selection.
//
// Safety model:
// - Multiple matching elements are rejected (ambiguous), never auto-selected.
// - Hidden candidates are rejected (timeout); disabled candidates are
//   rejected (disabled).
// - Non-Playwright errors (programming or application errors) are NOT
//   eligible for recovery: falling back would mask a genuine defect.
// - An action is executed exactly once. A timed-out action may already have
//   reached the application, so it is never blindly retried; the supplied
//   postcondition is inspected first.
// - A successful click alone is not a successful business operation: when a
//   postcondition is supplied, only a passed postcondition verifies the
//   outcome.
//
// Recovery records are per-test (one logger per Playwright test via the
// selfHeal fixture); no module-level mutable state is shared between tests.
// Records must never contain credentials, passwords, or tokens.

const SCHEMA = "self-heal-recovery/v1";

/**
 * Error thrown when self-healing cannot complete safely.
 * Carries the original failure cause(s) and, where applicable, the
 * recovery record so diagnostics survive the failure.
 */
class SelfHealError extends Error {
  constructor(message, { code, candidates = [], causes = [], record = null } = {}) {
    super(message);
    this.name = "SelfHealError";
    this.code = code;
    this.candidates = candidates;
    this.causes = causes;
    this.record = record;
  }
}

// A Playwright Locator exposes its method suite (count, waitFor, ...) on the
// prototype, not as own properties, so identity by class or own keys is
// unreliable (verified in the worker context: Object.keys is only
// _apiName/_frame/_selector, while typeof loc.count === "function"). The
// structural check accepts any object implementing the Locator surface,
// which covers both driver and worker instances.
function isPlaywrightLocator(value) {
  return Boolean(
    value && typeof value === "object" && typeof value.count === "function",
  );
}

/**
 * Normalize a candidate to { locator, label }. Accepts either a raw Playwright
 * locator, or a { locator, label } wrapper object.
 *
 * NOTE: a Playwright Locator has its own `.locator(css)` method on the
 * prototype, so `"locator" in candidate` is NOT a reliable wrapper test. A
 * candidate is treated as a wrapper only when it is itself NOT a locator and
 * it exposes a `.locator` property.
 */
function describeCandidate(candidate, defaultLabel) {
  let locator;
  let explicitLabel;

  if (isPlaywrightLocator(candidate)) {
    // Raw locator.
    locator = candidate;
  } else if (candidate && typeof candidate === "object" && "locator" in candidate) {
    // Wrapper: { locator, label }.
    locator = candidate.locator;
    explicitLabel = candidate.label;
  } else {
    locator = candidate; // not a locator, not a wrapper -> rejected below.
  }

  if (!isPlaywrightLocator(locator)) {
    throw new SelfHealError(
      `self-heal: "${defaultLabel}" is not a Playwright locator.`,
      { code: "invalid-candidate" },
    );
  }

  const label = explicitLabel || defaultLabel || String(locator);

  return { locator, label };
}

/**
 * Whether an error is a Playwright locator-resolution-phase failure
 * (timeout waiting for the element, strict-mode ambiguity, or a locator
 * call failure). Anything else — programming or application errors — is
 * NOT an eligible recovery trigger.
 */
function isLocatorResolutionError(err) {
  if (!err || typeof err !== "object") {
    return false;
  }

  // Locally, Playwright errors surface as name "TimeoutError" (timeouts) or
  // "Error" (e.g. strict-mode rejections); the original cross-realm tag
  // (tsName) is not always present on the received object, so fall back to
  // err.name. Programming/application errors carry other names.
  const name = err.name || err.tsName;
  if (name !== "TimeoutError" && name !== "Error") {
    return false;
  }

  // Playwright prefixes its own errors with the call site, e.g.
  // "locator.waitFor: Timeout ...ms exceeded." Method names are camelCase
  // (waitFor, isEnabled, ...), so allow upper- and lowercase letters.
  return /locator\.[A-Za-z_]+:/.test(String(err.message ?? ""));
}

function createRecord(label) {
  return {
    schema: SCHEMA,
    label,
    healed: false,
    resolution: null,
    action: null,
    postcondition: null,
    failure: null,
    timestamp: new Date().toISOString(),
    durationMs: 0,
  };
}

/**
 * Deterministic locator resolution: try the primary locator, then each
 * explicitly supplied fallback in order. Each candidate is rejected unless
 * it resolves to exactly one element that is visible and enabled.
 *
 * @returns {{ locator, healed, selected, record }} on success.
 * @throws {SelfHealError} code "resolution-failed" (no candidate usable)
 *   or "ineligible-error" (a non-locator error was hit; original rethrown
 *   as a cause).
 */
async function resolve({ primary, fallbacks = [], label = null, timeout = 5000 } = {}) {
  const candidates = [primary, ...fallbacks].map((c, i) =>
    describeCandidate(c, i === 0 ? "primary" : `fallback#${i}`),
  );

  if (candidates.length === 0) {
    throw new SelfHealError("self-heal: no primary locator supplied.", {
      code: "no-candidates",
    });
  }

  const record = createRecord(label ?? candidates[0].label);
  record.label = label ?? candidates[0].label;
  const started = Date.now();
  const attempts = [];

  for (let i = 0; i < candidates.length; i++) {
    const { locator, label: candLabel } = candidates[i];
    const attempt = { label: candLabel, reason: null, error: null, durationMs: 0 };
    const attemptStart = Date.now();

    try {
      const count = await locator.count();

      if (count === 0) {
        attempt.reason = "not-found";
      } else if (count > 1) {
        // Ambiguity is a rejection, never a signal to pick one of many.
        attempt.reason = "ambiguous";
        attempt.error = `resolved to ${count} elements; no candidate may be auto-selected.`;
      } else {
        try {
          await locator.waitFor({ state: "visible", timeout });
        } catch (err) {
          if (err instanceof SelfHealError) {
            throw err;
          }
          if (/strict mode violation/.test(String(err && err.message))) {
            attempt.reason = "ambiguous";
            attempt.error = err.message;
          } else if (isLocatorResolutionError(err)) {
            attempt.reason = "timeout";
            attempt.error = err.message;
          } else {
            // Non-locator error (programming/application): do not mask it
            // by falling back to other locators. Preserve the original.
            attempts.push(attempt);
            record.failure = {
              code: "ineligible-error",
              message: `self-heal: non-locator error while evaluating candidate "${candLabel}": ${err.message}`,
            };
            record.durationMs = Date.now() - started;
            throw new SelfHealError(record.failure.message, {
              code: "ineligible-error",
              candidates: attempts,
              causes: [err],
              record,
            });
          }
        }

        if (!attempt.reason && !(await locator.isEnabled())) {
          attempt.reason = "disabled";
        }
      }
    } catch (err) {
      // Programming/application error raised by count() or isEnabled()
      // (waitFor errors are classified in the inner catch above). Not an
      // eligible recovery trigger: abort and preserve the original error.
      if (err instanceof SelfHealError) {
        throw err;
      }
      attempts.push(attempt);
      record.failure = {
        code: "ineligible-error",
        message: `self-heal: non-locator error while evaluating candidate "${candLabel}": ${err.message}`,
      };
      record.durationMs = Date.now() - started;
      throw new SelfHealError(record.failure.message, {
        code: "ineligible-error",
        candidates: attempts,
        causes: [err],
        record,
      });
    } finally {
      attempt.durationMs = Date.now() - attemptStart;
    }

    attempts.push(attempt);

    if (!attempt.reason) {
      record.healed = i > 0;
      record.resolution = {
        result: "resolved",
        selected: candLabel,
        selectedIndex: i,
        attempts,
        durationMs: Date.now() - started,
      };
      record.durationMs = Date.now() - started;
      return { locator, healed: record.healed, selected: candLabel, record };
    }
  }

  record.resolution = {
    result: "failed",
    selected: null,
    attempts,
    durationMs: Date.now() - started,
  };
  record.failure = {
    code: "resolution-failed",
    message: `self-heal: no usable candidate (tried: ${attempts
      .map((a) => `${a.label} -> ${a.reason}`)
      .join(", ")}).`,
  };
  record.durationMs = Date.now() - started;

  throw new SelfHealError(record.failure.message, {
    code: "resolution-failed",
    candidates: attempts,
    record,
  });
}

/**
 * Execute the action on an already-resolved, validated locator exactly once.
 *
 * Safety: a thrown action error is NEVER retried — a timed-out click may
 * have already reached the application (duplicate submissions, destructive
 * operations). When a postcondition is supplied, it is inspected to decide
 * whether the desired state was achieved despite the error.
 *
 * Fills the action/postcondition fields of `record` in place.
 * @throws {SelfHealError} code "action-failed" or "postcondition-failed".
 */
async function act(page, { locator, healed, record }, { action, postcondition = null } = {}) {
  if (typeof action !== "function") {
    throw new SelfHealError(
      "self-heal: action must be a function (locator, page) => Promise.",
      { code: "invalid-action" },
    );
  }

  record.healed = Boolean(healed);
  record.action = { performed: false, attempts: 0, outcome: null, error: null };
  record.postcondition = { provided: typeof postcondition === "function", result: null };

  let actionError = null;

  try {
    await action(locator, page);
    record.action.performed = true;
  } catch (err) {
    // Single execution by design: no automatic retry of the action.
    actionError = err;
    record.action.error = { name: err.name, message: err.message };
  } finally {
    // Exactly one attempt is ever made; this field exists to make the
    // guarantee inspectable in the record.
    record.action.attempts = 1;
  }

  const checkPostcondition = async () => {
    if (typeof postcondition !== "function") {
      return;
    }
    try {
      record.postcondition.result = Boolean(await postcondition(locator, page));
    } catch (err) {
      record.postcondition.result = false;
      record.postcondition.error = { name: err.name, message: err.message };
    }
  };

  if (actionError) {
    // The action may have partially or fully reached the application before
    // it threw. Inspect the postcondition before concluding anything.
    await checkPostcondition();

    if (record.postcondition.result === true) {
      record.action.outcome = "action-error-verified";
      return;
    }

    record.action.outcome = "action-error-failed";
    record.failure = {
      code: "action-failed",
      message: `self-heal: action failed: ${actionError.message}`,
    };
    throw new SelfHealError(record.failure.message, {
      code: "action-failed",
      causes: [actionError],
      record,
    });
  }

  await checkPostcondition();

  if (typeof postcondition === "function") {
    if (record.postcondition.result === true) {
      record.action.outcome = "verified";
    } else {
      // A successful click alone is not a successful business operation.
      record.action.outcome = "postcondition-failed";
      record.failure = {
        code: "postcondition-failed",
        message: `self-heal: postcondition not satisfied after action: ${
          record.postcondition.error?.message ?? "postcondition returned a falsy value"
        }`,
      };
      throw new SelfHealError(record.failure.message, {
        code: "postcondition-failed",
        record,
      });
    }
  } else {
    // No postcondition supplied: the outcome is reported as unverified so it
    // can never be mistaken for a verified business result.
    record.action.outcome = "succeeded-unverified";
  }
}

/**
 * Composed entry point: deterministic resolution, then a single validated
 * action, then optional postcondition verification. Emits a full recovery
 * record on the supplied logger (including failures), and rethrows
 * SelfHealError when recovery or verification cannot complete safely.
 *
 * @returns {{ locator, record }}
 */
async function healAndAct(page, opts = {}, logger = null) {
  const { label, primary, fallbacks, timeout } = opts;
  const record = createRecord(label);
  const started = Date.now();

  let resolved;
  try {
    resolved = await resolve({ primary, fallbacks, label, timeout });
    record.healed = resolved.healed;
    record.resolution = resolved.record.resolution;
  } catch (err) {
    if (err instanceof SelfHealError) {
      record.resolution = err.record?.resolution ?? null;
      record.failure = err.record?.failure ?? { code: err.code, message: err.message };
    }
    if (logger) {
      record.durationMs = Date.now() - started;
      logger.add(record);
    }
    throw err;
  }

  try {
    await act(page, { locator: resolved.locator, healed: resolved.healed, record }, opts);
  } catch (err) {
    if (err instanceof SelfHealError) {
      record.failure = err.record?.failure ?? { code: err.code, message: err.message };
    }
    if (logger) {
      logger.add(record);
    }
    throw err;
  }

  record.durationMs = Date.now() - started;

  if (logger) {
    logger.add(record);
  }

  return { locator: resolved.locator, record };
}

/**
 * Create a per-test recovery logger. Records accumulate on this instance
 * only (no global state) and are attached to a test via testInfo.attach(),
 * making them inspectable in the existing HTML report.
 */
function createRecoveryLogger(context = {}) {
  const records = [];
  let attached = false;

  const logger = {
    records,

    add(record) {
      record.context = { ...context };
      records.push(record);
    },

    summary() {
      const outcomes = {};
      for (const record of records) {
        const key = record.failure?.code ?? record.action?.outcome ?? "pending";
        outcomes[key] = (outcomes[key] || 0) + 1;
      }
      return {
        recordCount: records.length,
        healedCount: records.filter((r) => r.healed).length,
        failedCount: records.filter((r) => r.failure).length,
        outcomes,
      };
    },

    // Idempotent: safe to call from both test code and fixture teardown.
    attach(testInfo) {
      if (!testInfo || attached) {
        return;
      }
      attached = true;

      testInfo.attach("self-heal: recovery report", {
        body: JSON.stringify(
          { schema: SCHEMA, context: { ...context }, summary: logger.summary(), records },
          null,
          2,
        ),
        contentType: "application/json",
      });
    },
  };

  return logger;
}

/**
 * Bind the self-healing API to a page and (optionally) a recovery logger,
 * for use from the selfHeal fixture.
 */
function selfHeal(page, { logger = null } = {}) {
  return {
    resolve: (opts) => resolve(opts),
    act: (resolved, opts) => act(page, resolved, opts),
    healAndAct: (opts) => healAndAct(page, opts, logger),
    logger,
  };
}

module.exports = {
  SelfHealError,
  resolve,
  act,
  healAndAct,
  createRecoveryLogger,
  selfHeal,
};
