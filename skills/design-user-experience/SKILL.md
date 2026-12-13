---
name: design-user-experience
description: Evaluate product scope, interfaces, and APIs from the user's perspective. Use for UX tradeoffs, decisions that depend on how a workflow feels, or UI and architecture choices without a codebase precedent.
license: MIT
---

# Design User Experience

## Prioritize the core workflow

Identify who uses the result and what they need to accomplish. Give maintainers the same consideration as end users and API consumers. Explain tradeoffs in terms of what each person will have to do.

Choose the better experience over implementation convenience. Technical foundations determine what to build first, not which experience to aim for.

Justify each feature, control, and option by how it supports the core workflow. Cut scope before sacrificing polish, including feedback, error states, transitions, alignment, and spacing.

## Prototype before committing

Use a cheap, disposable prototype to test a design before investing in production code.

Build **2–3 distinct prototypes** and compare them side by side when:

- A UI interaction or architectural decision has no precedent in the codebase.
- A product decision depends on how the experience feels, even if a precedent exists.

Try the same task in each version. For a UI, this might mean completing a workflow in throwaway HTML. For an API or architecture, try writing the same caller or making the same change in each design.
