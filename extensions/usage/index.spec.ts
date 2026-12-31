import { afterEach, beforeEach, expect, spyOn, test } from "bun:test"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import {
  type ExtensionAPI,
  type ExtensionCommandContext,
  createEventBus,
} from "@earendil-works/pi-coding-agent"

import usage from "./index.ts"

const claims = { "https://api.openai.com/auth": { chatgpt_account_id: "account-123" } }
const token = `header.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.signature`
const oauth = {
  type: "oauth",
  access: token,
  refresh: "fixture-refresh",
  expires: 2_000_000_000_000,
}
let agentDir: string
let previousAgentDir: string | undefined

beforeEach(() => {
  previousAgentDir = process.env.PI_CODING_AGENT_DIR
  agentDir = mkdtempSync(join(tmpdir(), "pi-tools-usage-"))
  process.env.PI_CODING_AGENT_DIR = agentDir
})

afterEach(() => {
  if (previousAgentDir === undefined) delete process.env.PI_CODING_AGENT_DIR
  else process.env.PI_CODING_AGENT_DIR = previousAgentDir
  rmSync(agentDir, { recursive: true, force: true })
})

async function runUsage(credentials: Record<string, unknown>, args = "") {
  writeFileSync(join(agentDir, "auth.json"), JSON.stringify(credentials))
  const commands = new Map<string, Parameters<ExtensionAPI["registerCommand"]>[1]>()
  usage({
    events: createEventBus(),
    registerCommand(name, command) {
      commands.set(name, command)
    },
  } satisfies Pick<ExtensionAPI, "events" | "registerCommand"> as unknown as ExtensionAPI)
  expect([...commands.keys()]).toEqual(["usage"])

  const notifications: [string, string][] = []
  const authLookups: string[] = []
  const ctx = {
    hasUI: true,
    modelRegistry: {
      async getProviderAuth(id: string) {
        authLookups.push(id)
        return { auth: { apiKey: token }, source: "OAuth" }
      },
    },
    ui: { notify: (message: string, level: string) => notifications.push([message, level]) },
  } as unknown as ExtensionCommandContext
  await commands.get("usage")?.handler(args, ctx)
  return { notifications, authLookups }
}

test("/usage shows Codex quota and never resolves the other providers", async () => {
  using fetchMock = spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({
      plan_type: "plus",
      rate_limit: {
        primary_window: { used_percent: 7, limit_window_seconds: 18_000, reset_at: 1_797_355_800 },
        secondary_window: { used_percent: 25, limit_window_seconds: 604_800 },
      },
    }),
  )

  const { notifications, authLookups } = await runUsage({
    anthropic: oauth,
    openai: oauth,
    "openai-codex": oauth,
  })

  expect(authLookups).toEqual(["openai-codex"])
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(fetchMock).toHaveBeenCalledWith(
    "https://chatgpt.com/backend-api/wham/usage",
    expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: `Bearer ${token}`,
        "chatgpt-account-id": "account-123",
      }),
    }),
  )
  expect(notifications).toEqual([
    [
      expect.stringMatching(
        /^ChatGPT Codex \(plus\)\n  5h: 93% left \(resets .+\)\n  Weekly: 75% left$/,
      ),
      "info",
    ],
  ])
})

test("/usage reports a rejected Codex login without exposing the response body", async () => {
  using fetchMock = spyOn(globalThis, "fetch").mockResolvedValue(
    new Response("private response detail", { status: 401 }),
  )

  const { notifications } = await runUsage({ "openai-codex": oauth })

  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(notifications).toEqual([["ChatGPT Codex: Login rejected. Try /login again.", "warning"]])
})

test("/usage ignores Claude, regular OpenAI, and non-OAuth credentials", async () => {
  using fetchMock = spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unexpected request"))

  const { notifications, authLookups } = await runUsage({
    anthropic: oauth,
    openai: oauth,
    "openai-codex": { type: "api_key", key: "fixture" },
  })

  expect(fetchMock).not.toHaveBeenCalled()
  expect(authLookups).toEqual([])
  expect(notifications).toEqual([
    ["No Codex login found. Run /login and choose OpenAI Codex.", "info"],
  ])
})

test("/usage does not accept a provider argument", async () => {
  using fetchMock = spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unexpected request"))

  const { notifications, authLookups } = await runUsage({ "openai-codex": oauth }, "codex")

  expect(fetchMock).not.toHaveBeenCalled()
  expect(authLookups).toEqual([])
  expect(notifications).toEqual([["Run /usage without arguments.", "warning"]])
})
