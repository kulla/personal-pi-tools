---
name: design-robust-systems
description: Design domain models, typed APIs, and reliable state changes. Use before implementing stateful or branching logic, integrating new requirements, parsing external data, or handling concurrent writes, retries, and crash recovery.
license: MIT
---

# Design Robust Systems

## Model the domain before writing logic

Trace how callers read and update the data. Define core types around domain constraints and choose structures that fit the dominant access patterns.

- If flags must stay in sync, model valid states and transitions explicitly. Centralize scattered mutations in a reducer.
- If each new variant adds branches across files, use a registry or a discriminated union with exhaustive handling.
- If access patterns drive complexity, consider an index, queue, or normalized collection.

Share structure, not every repeated line. Keep clear, local logic when an abstraction would add indirection without simplifying access, eliminating branches, or ruling out invalid states.

## Enforce types at boundaries

- Parse external inputs, including config, API payloads, and database rows, into domain types at entry. Handle parse errors there. Inside, trust the guarantees those types provide.
- Give same-primitive arguments with different meanings distinct types (e.g., branded IDs). Validate them at creation. Derive types from authoritative schemas rather than maintaining parallel definitions.
- Keep business rules in pure functions. Confine I/O and framework integration to a thin shell; keep transport and framework types out of public domain APIs.

For TypeScript syntax, see the **typescript-best-practices** skill.

## Integrate new requirements

Read the affected files. What design would you choose if the requirement had been present from the start? Use that as the target and deliver it in small, single-purpose commits.

Remove obsolete code first, then establish foundations needed by later steps (CI, tests, shared types). Update all affected references, including types, docs, examples, and design rationale.

## Separate independent writes before adding locks

If actors publish independent facts, give each its own file, key, branch, or state directory and merge on read. Workers updating different fields in one `state.json` still share a write target.

When an invariant requires shared mutation, enforce coordination with a single writer, sequential phases, a lock, or compare-and-swap. Instructions alone cannot prevent races.

## Make retries and crash recovery idempotent

For each state change, compare observed state with the goal and apply only the difference. Never assume a previous run completed a step it intended to perform.

- Publish file replacements by writing a temporary file in the same directory and atomically renaming it into place.
- Ensure the next run can distinguish abandoned locks, temporary files, partial records, and job claims from live work. Reconcile stale state before proceeding.

Check both cases: repeating a completed operation and restarting after interruption at any step. Both must converge on the intended state without duplicating effects.
