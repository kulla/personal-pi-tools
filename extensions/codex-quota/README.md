# Codex quota checkpoint

Monitor interactive Codex runs without needing the separate [`/usage` extension](../usage/README.md).

Create `~/.pi/agent/codex-quota.json` (or `codex-quota.json` inside `$PI_CODING_AGENT_DIR`) and restart Pi or run `/reload`. Set `"enabled": true`; monitoring is off by default. This is the full configuration with the default thresholds:

```json
{
  "enabled": true,
  "sampleIntervalSeconds": 60,
  "thresholds": [
    { "windowMinutes": 10, "percentagePoints": 5 },
    { "windowMinutes": 30, "percentagePoints": 10 }
  ],
  "lowRemainingPercent": 15
}
```

Remove a threshold from the array to disable it (`[]` disables both rolling checks). Set `lowRemainingPercent` to `null` to disable the crossing check. Sampling runs at request boundaries, no more often than once a minute; set a longer interval to reduce checks. If a new run starts within that interval, its baseline waits for the next eligible boundary rather than counting idle usage from an earlier reading.

The checkpoint applies to interactive `openai-codex` OAuth runs. **Continue** or **Steer** resets the baseline; **Steer** adds the instruction to the immediately following request, not the saved transcript. Use a normal Pi message for durable steering. **Stop** or Escape aborts the run without deleting its history. The checkpoint gates assistant turns, not Pi's separate compaction or cache-warming requests.

Readings are account-wide, including other sessions and subagents, and may lag. A pause lasting a sampling interval gets a new baseline before resuming; account activity during shorter pauses may still show up in the next reading. Missing quota, expired credentials awaiting Pi's refresh, or a failed check do not block the run. The Codex endpoint is undocumented and may change. These figures are subscription quotas, not API spend or Pi session usage.
