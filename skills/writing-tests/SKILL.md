---
name: writing-tests
description: Use when writing, changing, or reviewing unit, integration, or end-to-end tests. Check that tests catch regressions in observable behavior and survive internal refactors.
license: MIT
---

# Writing Tests

## Choose the test boundary

Exercise the public interface with a concrete input. Assert what callers can
observe: a return value, an error, state they can read back, or an external
side effect. For example, assert that checkout sends one charge request for
the correct amount, not that it calls a particular request builder.

In unit tests, cover decisions the unit owns. If checkout delegates discount
calculation, test that checkout charges the discounted total. Test the full
matrix of discount rules where those rules live. Move or merge unique cases
into the owning module’s tests and remove duplicates. Use integration or
end-to-end tests for behavior that spans modules.

## Check each test against two imagined changes

1. **Break the claimed behavior.** Would the test fail if the result were
   wrong or an effect were skipped or doubled? If not, strengthen the assertion.
   Derive expected values from the requirement without reproducing production
   logic. Check the actual outcome, not just the data the test set up.
2. **Refactor without changing behavior.** Would the test still pass if a
   helper were inlined or internal steps reordered? If not, replace assertions
   about those steps with assertions about the outcome.

For a conditional effect, cover both sides. “No receipt after a declined
payment” passes even if the system never sends receipts. Pair it with
“exactly one receipt after an approved payment.”

For errors, assert the type or code callers branch on. Check exact wording
only when the wording itself is part of the contract.

## Keep tests easy to read and run independently

- Name the scenario and expected outcome. Cover one behavior per test,
  using multiple assertions when they describe that behavior.
- Separate Arrange, Act, and Assert with blank lines rather than comments.
  Keep relevant inputs and expected results visible. Prefer a little
  duplication to helpers that hide the scenario or introduce branching.
- Make each test independent of execution order and shared mutable state.
  Prefer real dependencies. Use test doubles only when needed for isolation
  or determinism.
