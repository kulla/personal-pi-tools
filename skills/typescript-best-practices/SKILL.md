---
name: typescript-best-practices
description: Use when reading, writing, or reviewing TypeScript (.ts or .tsx) to model domain types, validate external data, and narrow values safely.
license: MIT
---

# TypeScript best practices

Follow project conventions when applying these rules.

## Validate at the boundary

- Treat external input as `unknown`, not `any`. Parse it once into a named domain type. Keep raw `Record<string, unknown>` values inside the parser; trust the parsed type downstream.
- Prefer the repository's runtime schema library over hand-written property checks. Infer the domain type from the schema (e.g. `z.infer<typeof schema>`).
- Brand interchangeable-looking primitives such as `AgentId` and `SessionId` with the project's `Branded` helper or an intersection like `string & { readonly __brand: "AgentId" }`. Establish the brand with a guard that verifies the domain rules (`input is AgentId`), never with `as`.

## Model valid states

- When fields depend on the variant, use a union tagged by `kind` or `type` instead of one object with optional fields.
- Use the simplest type that supports every required operation. Keep `T[]` if empty input is valid. If code needs `!`, a cast, or an “impossible” throw to access the first element, require `readonly [T, ...T[]]` and establish non-emptiness at the caller.
- Encode relationships in the shape: store pairs as `[T, T][]` rather than a flat array of even length, or a range as a start plus a validated nonnegative duration.
- Derive types from authoritative values and signatures with `typeof`, `Pick`, `Omit`, `Parameters`, `ReturnType`, or `Awaited` rather than duplicating declarations.

## Narrow without guessing

- Prefer a discriminant switch for variants. For exhaustive switches, check the remaining value in `default` with `value satisfies never;` so adding a variant breaks compilation.
- Use `in` for property presence, `typeof` for primitives, and `instanceof` for class instances. Presence alone doesn't validate a property's value.
- Name custom guards `isX` or `hasX`. Verify both branches of the predicate: a check for positive numbers cannot claim `x is number`, because `false` would incorrectly exclude zero and negative numbers.
- Use `satisfies` to check a literal against a type without replacing its inferred type. It performs no runtime validation. Use an `as` assertion only after validation and only if TypeScript can't infer the proven fact.

## APIs and diagnostics

- Prefer named object arguments over positional arguments. Skip argument objects on hot paths such as render loops and tokenizers.
- Use the project's structured logger with enough context to trace a failure by ID. Don't ship `console.log` diagnostics.
