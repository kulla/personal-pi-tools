---
name: minimal-implementation
description: >
  Find the simplest implementation that meets requirements and simplify
  existing code without changing behavior. Use for feature implementation,
  bug fixes, refactoring, code cleanup, readability improvements, and code
  reviews.
license: MIT
---

# Minimal implementation

Minimize maintenance cost, not line count. Correctness and readability come
before brevity. Propose scope reductions rather than silently dropping requirements.

## Establish what must hold

Follow project instructions and established conventions in neighboring code.
Read enough surrounding code, callers, and tests to identify affected contracts
and failure modes. Follow evidence beyond the initial scope, but keep unrelated
cleanup out of the change. Ask when ambiguity affects correctness, safety, or
irreversible work. Otherwise state a reasonable assumption and proceed.

For cleanup without an explicit scope, focus on recently changed code.
When refactoring or cleaning up, preserve observable behavior, including
outputs, errors, side effects, evaluation order, and edge cases. If equivalence
is uncertain, verify it first or leave the code unchanged.

For bugs, trace the failing path to the code responsible for enforcing the
violated invariant. If one caller breaks a shared helper's contract, fix that
caller rather than weakening the contract. Check the other callers too.

## Choose the simplest fit

Consider these options in order. Stop at the first clear fit for the required
behavior, security, accessibility, compatibility, and performance. Skip options
that need awkward adaptation.

1. **Subtract.** Can deletion solve the problem? Remove dead code and redundant
   checks in scope. For prompts and docs, trim repeated instructions and oversized
   templates; delete reference files with no unique content rather than leaving stubs.
2. **Reuse** a project helper, type, or pattern whose contract fits.
3. **Use the standard library.**
4. **Use native platform features** such as form controls, CSS, or database constraints.
5. **Use an existing dependency.**
6. **Write a small, direct implementation.** Prefer a new dependency when it
   avoids substantial complexity or correctness risk.

Add abstractions, configuration, parsers, and guards only for current needs,
including framework contracts. Preserve trust-boundary validation, error handling
that prevents data loss, and configuration or calibration needed in production.

## Make code easy to understand

A reader should be able to tell where a value comes from and what can change it.

- Prefer explicit control flow over dense expressions and nested conditionals.
  Name non-obvious decisions by their intent.
- Inline wrappers and pass-through adapters that add no useful boundary. Keep
  abstractions that clarify intent or separate concerns, even with one caller.
- Prefer return values to mutation. Keep state as local as its lifetime allows:
  local variables before fields, fields before module state, module state before globals.
- Derive values instead of synchronizing copies. Make each decision once and
  pass the result rather than repeating the logic across layers.
- Enforce each invariant at its boundary so consumers can rely on it.

When a deliberate trade-off imposes a meaningful limit, comment on why it's
acceptable here, the known limit, and how to move past it if useful and known.

## Verify and report

Run the project's existing checks. Cover changed behavior and meaningful edge
cases in proportion to risk, not diff size. For bugs, add a regression check
and confirm it fails before the fix and passes afterward. Without a test setup,
use the smallest suitable runnable check rather than introducing a framework.

For edits, summarize changes, verification, and anything unverified. For reviews,
lead with concrete findings and don't edit unless asked. For code requests,
provide the code. Explain skipped work, trade-offs, and when to revisit known
limits only when relevant.
