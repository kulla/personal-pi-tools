import { expect, spyOn, test } from "bun:test"

import { createEventBus } from "@earendil-works/pi-coding-agent"

import { getCodexUsageReader } from "./codex-usage.ts"

test("the command and checkpoint share pending and recent quota reads in one session", async () => {
  const claims = { "https://api.openai.com/auth": { chatgpt_account_id: "account-123" } }
  const token = `header.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.signature`
  const events = createEventBus()
  const command = getCodexUsageReader(events)
  const checkpoint = getCodexUsageReader(events)
  using fetchMock = spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({ rate_limit: { primary_window: { used_percent: 7 } } }),
  )

  const [manual, sample] = await Promise.all([
    command.read(token),
    checkpoint.sample(token, 60_000),
  ])
  const recent = await checkpoint.sample(token, 60_000)

  expect(sample).toBe(manual)
  expect(recent).toBe(manual)
  expect(fetchMock).toHaveBeenCalledTimes(1)
})
