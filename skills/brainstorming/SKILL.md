---
name: brainstorming
description: Explore and compare fundamentally different software design and architecture alternatives before choosing an implementation. Use when brainstorming architecture, abstractions, data models, APIs, state management, component boundaries, refactoring strategies, or implementation approaches, or when evaluating competing technical designs. Not for executing an already-decided implementation.
---

# Software design brainstorming

Explore broadly before judging. Then converge on the simplest sufficient, robust design for the actual problem. Do not implement or modify source code unless explicitly requested separately.

## 1. Understand the problem

- Identify the desired behavior, invariants, constraints, and decision to be made.
- Inspect relevant existing code, types, dependencies, tests, and architectural conventions when available. Read only what is needed. Distinguish observed facts from assumptions.
- Separate hard requirements from preferences and hypothetical future needs. Challenge unnecessary constraints and abstractions.
- Ask only questions whose answers could materially change the recommendation. If answers are unavailable, proceed under explicit assumptions and give conditional advice where needed.
- Consult authoritative documentation or existing implementations when useful and permitted. Verify claims about specific libraries; do not invent APIs, benchmarks, or project facts. Distinguish established patterns from novel proposals.

## 2. Diverge: generate distinct alternatives

Generate alternatives before evaluating, ranking, or selecting them. Aim for 4–7 fundamentally different approaches; use fewer when genuinely distinct, relevant alternatives are exhausted. Do not manufacture variants to meet a quota.

Explore these directions independently, adapting them to the problem:

| Direction                  | Question                                                                               |
| -------------------------- | -------------------------------------------------------------------------------------- |
| Minimalism                 | What is the simplest sufficient solution using existing primitives?                    |
| Conventional               | How would an established, idiomatic design solve this?                                 |
| Alternative abstraction    | What changes if responsibilities, ownership, or component boundaries move?             |
| Alternative representation | What changes if the data model, state representation, or source of truth changes?      |
| Alternative mechanism      | Can control flow, computation strategy, timing, or communication model change?         |
| Unconventional             | Which assumption can be inverted to reveal a different viable solution?                |
| Problem elimination        | Can the requirement be reframed, derived, removed, or satisfied without new machinery? |

These are exploration lenses, not mandatory output categories. Include a baseline (existing design, no change, or minimal direct implementation) when feasible. Seek at least one credible alternative that challenges the initial framing or prevailing architecture. Do not force novelty when it adds no value.

**Diversity gate:** Before evaluating, check that alternatives differ in substantive mechanisms, representations, ownership, or architecture. Merge cosmetic variants. If all alternatives share the same central design assumption, deliberately explore its opposite or explain why that assumption is unavoidable. Reject only demonstrably infeasible alternatives at this stage; state the constraint that excludes them if useful. Do not eliminate viable options merely because they are unfamiliar or initially appear inferior.

## 3. Converge: evaluate alternatives

Evaluate all retained alternatives against the same problem and hard requirements. Prioritize simplicity and correctness, then maintainability and robustness; adjust priorities to the actual requirements and risks.

Consider only decision-relevant criteria:

- Correctness: invariants, edge cases, failure modes, and concurrency where relevant.
- Simplicity: conceptual load, moving parts, indirection, and state duplication; shorter code is not necessarily simpler.
- Maintainability: cohesion, coupling, readability, testability, and debugging.
- Evolution: foreseeable changes, migration cost, reversibility, and extension points justified by concrete needs.
- Operational properties: performance, memory, scalability, reliability, and security where relevant.
- Fit: compatibility with existing architecture, tooling, and team constraints.

Compare concrete consequences, not generic pattern stereotypes. Identify the cost of each benefit. Distinguish unavoidable complexity from incidental complexity. Do not claim performance superiority without evidence or a clear cost model. Avoid speculative future-proofing, false precision, and arbitrary numeric scores.

## 4. Present the decision

Use the following output structure. Keep prose concise, concrete, and understandable without requiring familiarity with named design patterns.

### Problem and constraints

Briefly state the decision, key requirements, and material assumptions or unknowns. Include relevant codebase findings when available.

### Alternatives

For each alternative, use the same structure:

#### N. Descriptive name

**Core idea:** Explain the essential mechanism in 1–3 plain-language sentences. State what fundamentally distinguishes this approach from the others.

**Pseudocode:** Show the smallest useful sketch of the mechanism. Use the project's relevant programming language; default to TypeScript if no language is established. Use idiomatic syntax and meaningful domain names. Illustrate relevant data structures, ownership, interfaces, state transitions, or control flow. Keep examples comparable by using the same representative scenario across alternatives. Omit boilerplate, unrelated setup, and production details. Label omitted behavior or invented interfaces when material. Prefer roughly 5–20 lines; exceed only when needed to explain the design. Pseudocode need not compile but must not misrepresent the mechanism. If no change is proposed, show the existing or simplified flow.

**Pros:** Concrete benefits for this problem, ideally 2–4 short bullets.

**Cons:** Concrete costs and trade-offs, ideally 2–4 short bullets. Do not invent disadvantages to balance the list.

**When to use:** Conditions under which this design is preferable, including suitable scope and constraints.

**Limitations:** Assumptions, failure boundaries, scaling constraints, or conditions that make this design unsuitable. Distinguish hard limits from ordinary costs; avoid repeating the cons.

### Comparison

Use a compact table with one row per alternative and a small set of discriminating criteria. Use specific qualitative judgments or factual values, not unsupported numerical ratings. Highlight decisive trade-offs rather than duplicating the full descriptions.

### Overall recommendation

- Select one approach for the given problem. Explain why it wins against the strongest competing alternative under the stated constraints.
- Prefer the simplest design that satisfies hard requirements and credible foreseeable needs. Recommend additional complexity only when its benefit is concrete and material.
- State the decisive downside or limitation of the recommended approach and when to choose a different one instead.
- If evidence is insufficient, make the recommendation conditional and identify the specific question, measurement, or small experiment that would resolve the uncertainty. Do not pretend a winner is established.
- Where useful, identify a minimal next step to validate the design. Do not execute it or change code as part of this skill.

## Final quality check

Before responding, ensure:

- Exploration preceded judgment and alternatives are fundamentally distinct.
- Every alternative has an understandable core idea, project-language pseudocode, pros, cons, usage conditions, and limitations.
- Evaluation reflects actual requirements and applies comparable criteria across alternatives.
- The final recommendation is specific, justified, and explicit about uncertainty and conditions that would change it.
- The response contains no unnecessary abstractions, invented facts, or unsolicited implementation.
