---
name: brainstorming
description: Explore and compare distinct software designs before choosing an approach. Use when brainstorming or evaluating architectures, APIs, abstractions, data models, state management, component boundaries, or refactoring and implementation strategies. Not for implementing a settled design.
---

# Software design brainstorming

Recommend a design. Leave implementation, source changes, and validation experiments to a separate request.

## Frame the decision

Identify the desired behavior and invariants. Separate hard constraints from preferences and speculative needs. Inspect only the code, tests, dependencies, and conventions relevant to the decision. Verify library claims against authoritative docs or implementations when permitted; flag unverified assumptions. Distinguish established practices from new proposals.

Ask only questions that could change the recommendation. If answers are unavailable, proceed under explicit assumptions.

## Generate alternatives before judging them

Aim for 4–7 genuinely distinct approaches, fewer when worthwhile options run out. Include the current design or a minimal solution using existing primitives as a baseline when feasible.

Consider the idiomatic solution, then vary what matters:

- Who owns the behavior? Where do component boundaries fall?
- How is state represented? What is the source of truth?
- When and where does computation happen? How do components communicate?
- Can reframing the requirement or deriving the result eliminate new machinery?

Seek a credible challenge to the prevailing design. If every option shares a central assumption, explore its opposite or explain why the assumption is unavoidable. Merge cosmetic variants. At this stage, discard only options a concrete constraint rules out.

## Compare on equal terms

Apply the same requirements and criteria to every option. Prioritize correctness and simplicity, then maintainability and robustness, adjusting for actual risks. Judge simplicity by the concepts, moving parts, and duplicated state the design adds, not line count.

Consider failure modes, concurrency, testability, migration, reversibility, operational costs, security, and project fit only where they affect the decision. Tie benefits and costs to specific mechanisms. Support performance claims with evidence or an explicit cost model.

## Present the decision

### Problem and constraints

Summarize the decision, requirements, relevant codebase findings, assumptions, and material unknowns.

### Alternatives

Give each option a numbered, descriptive heading and these fields:

- **Core idea:** Explain the distinguishing mechanism in 1–3 plain-language sentences.
- **Pseudocode:** Show the same representative scenario in the project’s language (default TypeScript). Use idiomatic domain names and the smallest faithful sketch, typically 5–20 lines. For no change, show the existing flow. Flag material omissions and invented interfaces.
- **Pros:** Concrete benefits for this problem.
- **Cons:** Costs and trade-offs. Aim for 2–4 short bullets each for pros and cons without padding.
- **When to use:** Conditions that favor this option.
- **Limitations:** Assumptions or hard boundaries that make it unsuitable, distinct from ordinary costs.

### Comparison

Use a compact table with one row per option and only criteria that distinguish them. Give specific qualitative judgments or factual values, not arbitrary scores.

### Overall recommendation

Choose the simplest design that meets hard requirements and credible foreseeable needs. Explain why it beats the strongest rival, what justifies any extra complexity, its main downside, and when to switch.

If evidence is insufficient, make the choice conditional. Identify the question, measurement, or smallest experiment that would settle it.
