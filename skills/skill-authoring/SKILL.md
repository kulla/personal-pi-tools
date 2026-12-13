---
name: skill-authoring
description: Create, refactor, update, or review agent skills (SKILL.md) for clarity, reliability, portability, and token efficiency.
---

# Objective

Maximize skill effectiveness while minimizing unnecessary context,
constraints, and execution overhead.

## Content

Include information that materially improves agent behavior:

- Non-obvious domain knowledge and project conventions.
- Decision criteria and meaningful constraints.
- Required outcomes and acceptance criteria.
- Workflows whose execution order matters.
- Known failure modes and their prevention.

Omit:

- Knowledge and capabilities the target models already possess.
- Generic advice, motivational language, and redundant instructions.
- Unnecessary reasoning instructions or procedural micromanagement.
- Speculative requirements and premature abstractions.

Prefer specifying what must be achieved over how to achieve it.
Prescribe procedures when correctness depends on them.

## Description

Use a concise, discriminating description that states:

- What the skill does.
- When it should be activated.

Include relevant terminology for discovery.
Avoid broad descriptions, unnecessary detail, and overlapping scope.

## Structure and Context

Keep SKILL.md self-contained for its common use cases.

- Target 300–800 tokens for ordinary skills; less when sufficient.
- Stay below 500 lines and 5,000 tokens.
- Move substantial, conditionally relevant information into references/.
- Explicitly state when each reference should be loaded.
- Avoid additional files and indirection without a concrete benefit.
- Use examples only when they clarify non-obvious behavior.

Prefer portable instructions over model- or harness-specific assumptions.

## Deterministic Operations

Delegate repeatable, algorithmic operations to existing tools
or scripts when this improves reliability or efficiency.

Introduce new scripts only when justified.
Keep script interfaces simple and tool output concise.

## Refactoring

When updating an existing skill:

- Identify its purpose, constraints, and intended behavior.
- Preserve meaningful requirements and domain knowledge.
- Remove repetition, obsolete instructions, and unnecessary constraints.
- Consolidate overlapping instructions.
- Simplify structure without sacrificing clarity or reliability.

Do not silently remove or change intended behavior.

## Validation

Verify that:

- Description enables appropriate activation.
- Every instruction serves the skill's objective.
- Requirements are concrete and unambiguous.
- Instructions do not contradict each other.
- Conditional information is loaded only when relevant.
- Referenced files and tools exist.
- No simpler formulation preserves the same effectiveness.

For reviews and refactoring, summarize material changes,
their rationale, and unresolved trade-offs.
