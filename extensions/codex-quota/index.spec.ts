import { afterEach, beforeEach, expect, spyOn, test } from "bun:test"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

import {
  DefaultResourceLoader,
  type ExtensionUIContext,
  SessionManager,
  SettingsManager,
  createAgentSession,
} from "@earendil-works/pi-coding-agent"

import quotaCheckpoint from "./index.ts"

const claims = { "https://api.openai.com/auth": { chatgpt_account_id: "account-123" } }
const token = `header.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.signature`
const oauth = {
  type: "oauth",
  access: token,
  refresh: "fixture-refresh",
  expires: Date.now() + 86_400_000,
}
let agentDir: string
let previousAgentDir: string | undefined

beforeEach(() => {
  previousAgentDir = process.env.PI_CODING_AGENT_DIR
  agentDir = mkdtempSync(join(tmpdir(), "pi-tools-codex-quota-"))
  process.env.PI_CODING_AGENT_DIR = agentDir
})

afterEach(() => {
  if (previousAgentDir === undefined) delete process.env.PI_CODING_AGENT_DIR
  else process.env.PI_CODING_AGENT_DIR = previousAgentDir
  rmSync(agentDir, { recursive: true, force: true })
})

function codexResponse(tool?: { name: string; arguments: string }) {
  const item = tool && {
    ...tool,
    type: "function_call",
    id: "fc_1",
    call_id: "call_1",
    status: "completed",
  }
  const events = [
    ...(item
      ? [
          { type: "response.output_item.added", output_index: 0, item: { ...item, arguments: "" } },
          { type: "response.output_item.done", output_index: 0, item },
        ]
      : []),
    { type: "response.completed", response: { status: "completed", output: item ? [item] : [] } },
  ]
  return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""), {
    headers: { "content-type": "text/event-stream" },
  })
}

test.each(["Continue", "Steer", "Stop", "Dismiss", "Already done"])(
  "quota checkpoint: %s in a Pi session",
  async (action) => {
    writeFileSync(join(agentDir, "auth.json"), JSON.stringify({ "openai-codex": oauth }))
    writeFileSync(join(agentDir, "codex-quota.json"), JSON.stringify({ enabled: true }))
    writeFileSync(join(agentDir, "fixture.txt"), "previous tool output")
    const settingsManager = SettingsManager.inMemory({
      transport: "sse",
      defaultProvider: "openai-codex",
      defaultModel: "gpt-6-luna",
    })
    const resourceLoader = new DefaultResourceLoader({
      cwd: agentDir,
      agentDir,
      settingsManager,
      extensionFactories: [quotaCheckpoint],
    })
    await resourceLoader.reload()
    const { session } = await createAgentSession({
      cwd: agentDir,
      settingsManager,
      resourceLoader,
      sessionManager: SessionManager.inMemory(),
    })
    const shown = Promise.withResolvers<string>()
    const choose = Promise.withResolvers<string | undefined>()
    let dialogs = 0
    const steer = "Follow the revised instruction"
    let inputs = 0
    await session.bindExtensions({
      mode: "tui",
      uiContext: {
        select(title) {
          shown.resolve(title)
          dialogs++
          return dialogs === 1 && action === "Steer" ? Promise.resolve("Steer") : choose.promise
        },
        input: async () => (++inputs === 1 ? undefined : steer),
      } satisfies Pick<ExtensionUIContext, "select" | "input"> as unknown as ExtensionUIContext,
    })
    let now = Date.now()
    const reset = Math.floor(now / 1000) + 3600
    using _clock = spyOn(Date, "now").mockImplementation(() => now)
    let readings = 0
    const requests: string[] = []
    const fetch = async (
      resource: Parameters<typeof globalThis.fetch>[0],
      options?: Parameters<typeof globalThis.fetch>[1],
    ) => {
      const url = resource instanceof Request ? resource.url : resource.toString()
      if (url.endsWith("/wham/usage")) {
        readings++
        return Response.json({
          rate_limit: {
            primary_window: {
              used_percent: [38, 44][readings - 1] ?? 51,
              reset_at: reset,
              limit_window_seconds: 18_000,
            },
          },
        })
      }
      if (!url.endsWith("/codex/responses")) throw new Error("Unexpected request")
      const body = options?.body
      if (typeof body !== "string" && !(body instanceof Uint8Array))
        throw new Error("Unexpected request body")
      requests.push(
        typeof body === "string" ? body : Buffer.from(Bun.zstdDecompressSync(body)).toString(),
      )
      now += 60_000
      return codexResponse(
        (requests.length === 1 && action !== "Already done") ||
          (requests.length === 2 && action === "Continue")
          ? { name: "read", arguments: '{"path":"fixture.txt"}' }
          : undefined,
      )
    }
    using _fetches = spyOn(globalThis, "fetch").mockImplementation(
      Object.assign(fetch, { preconnect: globalThis.fetch.preconnect }),
    )
    const done = session.prompt("Read the fixture")
    try {
      const title = await Promise.race([shown.promise, done])
      if (action === "Already done") {
        expect(title).toBeUndefined()
        expect(dialogs).toBe(0)
        expect(readings).toBe(1)
        expect(requests).toHaveLength(1)
        return
      }
      expect(title).toContain("62% to 56%")
      expect(title).toContain("1 turn · 1 tool call")
      expect(title).toContain("Recent tools: read")
      expect(requests).toHaveLength(1)
      if (action === "Continue") now += 5 * 60_000
      choose.resolve(action === "Dismiss" ? undefined : action)
      await done
      if (action === "Stop" || action === "Dismiss") {
        expect(requests).toHaveLength(1)
        expect(session.isIdle).toBe(true)
        await session.prompt("Resume manually")
        expect(requests[1]).toContain("Resume manually")
        expect(requests[1]).toContain("previous tool output")
      } else if (action === "Continue") {
        expect(requests).toHaveLength(3)
        expect(dialogs).toBe(1)
      } else {
        expect(requests).toHaveLength(2)
        expect(dialogs).toBe(2)
        expect(requests[1]).toContain(steer)
      }
    } finally {
      choose.resolve(undefined)
      await session.abort()
      session.dispose()
    }
  },
)
