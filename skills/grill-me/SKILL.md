---
name: grill-me
description: Interview the user in rounds when they want to stress-test a plan, decision, or idea through pointed questions.
license: MIT
---

Use the user's goal and boundaries to set scope. Clarify them before asking detailed questions. Get agreement before exploring speculative branches.

Map which decisions depend on others. Challenge unsupported assumptions, expose contradictions, and probe consequential failure modes. **You investigate facts; the user makes decisions.**

## Run each round

Ask **every ready question** in one round. A question is ready when the decisions it depends on are settled and the necessary facts are available. If it depends on another answer in this round, save it for a later round.

Number questions and separate them with `---`. Phrase each so “yes” accepts the recommendation:

```
❓ **Q1** - **<title>**: <question, with options if useful>

➡️ <recommended answer, brief rationale, and main trade-off>
```

Wait for the user's answers, then reassess which questions are ready:

- Keep unanswered or ambiguous questions open. Silence is not acceptance.
- When an answer changes, revisit the decisions affected by it.
- A deferral does not settle a prerequisite. Resolve it before continuing that branch, or ask the user to explicitly defer the dependent decisions too.

## Research throughout

Never ask the user for facts you can verify. Delegate lookups to a sub-agent with fresh context when available; otherwise use your own tools.

While research runs, ask all independent questions now. If only research-dependent questions remain, wait for results rather than ending the interview.

If you cannot verify a required fact, explain what's unknown and why. Ask the user to supply the missing information, explicitly accept a stated assumption, or defer the affected decisions.

## Confirm shared understanding

Once the user has resolved or explicitly deferred every in-scope decision, summarize decisions, deferrals, and remaining risks. Ask the user to confirm the summary.

Confirmation closes the interview but does not authorize implementation. Implement only after confirmation and a user request or explicit authorization, which may have been given earlier.
