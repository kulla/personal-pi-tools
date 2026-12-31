# personal-pi-tools

My personal [pi](https://github.com/earendil-works/pi) tools package.

## Install

```bash
pi install git:github.com/kulla/personal-pi-tools
```

## Extensions

### Bell

Rings the terminal bell when an agent run settles and Pi is ready for input.

### /luna and /sol

Switches to `openai-codex/gpt-6-luna` or `openai-codex/gpt-6.1-sol` while preserving conversation history. Uses existing Pi model registration and authentication.

### /usage

Shows remaining ChatGPT Codex quota and reset times.

### Codex quota checkpoint

[Opt-in checkpoint](extensions/codex-quota/README.md) for interactive Codex runs.

### /commit

Generates a conventional commit message from the current pi session and git diff, opens it in an editor for review, then stages all changes and commits with the accepted message.

### /undo

Aborts the current pi turn if one is running, waits for pi to become idle, then rewinds the session without creating a summary.

### /revert

Stops the current pi workflow, stashes tracked and untracked repository changes, then rewinds the session to the first entry after the latest git commit.

### /caveman

Adds a technical caveman-style prompt to every agent turn; explanations favor clarity and pseudocode over brevity.

## Skills

### `/skill:skill-authoring`

Creates, refactors, updates, or reviews agent skills for clarity, reliability, portability, and token efficiency. Loads when working on `SKILL.md` files.

### `/skill:brainstorming`

Loads when comparing software architecture or implementation approaches before choosing a design. Explores distinct alternatives, weighs trade-offs, and recommends a fit; does not implement an already-decided solution.

### `/grill-me`

Stress-tests plans and decisions with focused questions, research, and trade-off analysis.

### `/skill:minimal-implementation`

Finds the smallest safe solution by reusing existing code and avoiding needless complexity.

### `/skill:typescript-best-practices`

Applies TypeScript type modeling, narrowing, and boundary validation practices.

### `/skill:writing-tests`

Writes unit, integration, and end-to-end tests that verify observable behavior rather than implementation details.

## Sources

- `/grill-me`: [mattpocock/skills - /grilling](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md) — MIT
- `/caveman`: [kuba-guzik/caveman-micro](https://github.com/kuba-guzik/caveman-micro) — MIT
- `/skill:minimal-implementation`: [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail/blob/main/skills/ponytail/SKILL.md) — MIT; also incorporates:
  - [Subtract Before You Add](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-subtract-before-you-add/SKILL.md)
  - [Laziness Protocol](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-laziness-protocol/SKILL.md)
  - [Minimize Reader Load](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-minimize-reader-load/SKILL.md)
- `/skill:typescript-best-practices`: [cursor/plugins](https://github.com/cursor/plugins/blob/main/pstack/skills/typescript-best-practices/SKILL.md) — MIT
- `/skill:writing-tests` (Test Behavior, Not Implementation): [cursor/plugins](https://github.com/cursor/plugins/blob/main/pstack/skills/principle-test-behavior-not-implementation/SKILL.md) — MIT
- Codex quota fetching (`/usage` and checkpoint): Adapted from [pi-lean-usage](https://github.com/awesamarth/pi-lean-usage) by Samarth Saxena — MIT
