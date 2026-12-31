import { readFileSync } from "node:fs"
import { join } from "node:path"

import {
  type ExtensionAPI,
  getAgentDir,
  readStoredCredential,
} from "@earendil-works/pi-coding-agent"

import { codexProvider, getCodexUsageReader, remainingPercent } from "../../utils/codex-usage.ts"
import { type QuotaReading, observeQuota, quotaSettings } from "./quota.ts"

const minute = 60_000

function loadSettings() {
  try {
    const value: unknown = JSON.parse(readFileSync(join(getAgentDir(), "codex-quota.json"), "utf8"))
    return quotaSettings(value)
  } catch {
    return undefined
  }
}

function progress(): { turns: number; calls: number; tools: string[] } {
  return { turns: 0, calls: 0, tools: [] }
}

function duration(ms: number) {
  const minutes = Math.max(0, Math.floor(ms / minute))
  if (minutes === 0) return "less than a minute"
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}min`
}

export default function (pi: ExtensionAPI) {
  const settings = loadSettings()
  if (!settings || (!settings.thresholds.length && settings.lowRemainingPercent === null)) return
  const usage = getCodexUsageReader(pi.events)

  let run:
    | {
        since: number
        history: QuotaReading[]
        accountId?: string
        progress: ReturnType<typeof progress>
      }
    | undefined

  async function sampleQuota(since: number, intervalMs: number) {
    // Don't add an OAuth refresh to the critical path. Pi refreshes credentials for its own requests.
    const credential = readStoredCredential(codexProvider)
    if (credential?.type !== "oauth" || credential.expires <= Date.now()) return
    const sample = await usage.sample(credential.access, intervalMs).catch(() => undefined)
    if (!sample || sample.startedAt < since) return
    const window = sample.report.windows.find((window) => window.seconds === 18_000)
    const resetsAt = window?.resetsAt?.getTime()
    if (!window || resetsAt === undefined || resetsAt <= Date.now()) return

    return {
      accountId: sample.accountId,
      reading: { at: sample.at, resetsAt, remaining: remainingPercent(window.usedPercent) },
    }
  }

  pi.on("agent_start", (_event, ctx) => {
    if (ctx.mode === "tui" && ctx.hasUI) {
      run ??= { since: Date.now(), history: [], progress: progress() }
    }
  })
  pi.on("agent_settled", () => {
    run = undefined
  })
  pi.on("turn_end", (event) => {
    if (!run) return
    run.progress.turns++
    run.progress.calls += event.toolResults.length
    run.progress.tools = [
      ...run.progress.tools,
      ...event.toolResults.map((result) => result.toolName),
    ].slice(-5)
  })

  // Pi awaits context transforms only when it has selected a next assistant request.
  // By this point Pi has already drained its steering queue for that request.
  pi.on("context", async (event, ctx) => {
    if (!run || ctx.signal?.aborted) return
    const model = ctx.model
    if (
      model?.provider !== codexProvider ||
      !ctx.modelRegistry.isUsingOAuth(model) ||
      ctx.modelRegistry.getProviderAuthStatus(codexProvider).source !== "stored"
    ) {
      run.since = Date.now()
      run.history = []
      return
    }

    const sample = await sampleQuota(run.since, settings.intervalMs)
    if (!sample || ctx.signal?.aborted) return
    const { resetsAt } = sample.reading
    const current = sample.reading
    if (run.accountId !== sample.accountId) run.history = []
    run.accountId = sample.accountId
    const decision = observeQuota(run.history, current, settings)
    run.history = decision.history
    if (!decision.from) return

    const { turns, calls, tools } = run.progress
    const title = [
      "Codex quota checkpoint",
      "",
      `Quota dropped from ${Number(decision.from.remaining.toFixed(2))}% to ${Number(current.remaining.toFixed(2))}% remaining in ${duration(current.at - decision.from.at)}.`,
      `Five-hour allowance resets in ${duration(resetsAt - Date.now())}.`,
      "",
      "Since the last checkpoint:",
      `  ${turns} turn${turns === 1 ? "" : "s"} · ${calls} tool call${calls === 1 ? "" : "s"}`,
      ...(tools.length ? [`  Recent tools: ${tools.join(", ")}`] : []),
      "",
      "Usage is account-wide and may include other sessions.",
    ].join("\n")
    const options = { signal: ctx.signal }
    let instruction: string | undefined
    while (!ctx.signal?.aborted) {
      const choice = await ctx.ui.select(title, ["Continue", "Steer", "Stop"], options)
      if (choice === "Steer") {
        instruction = (
          await ctx.ui.input("Instruction for the next request", undefined, options)
        )?.trim()
        if (!instruction) continue
      } else if (choice !== "Continue") {
        ctx.abort()
        return
      }
      if (ctx.signal?.aborted) return
      // Rebase short waits without fetching twice; refresh after a longer pause if due.
      const now = Date.now()
      if (now >= resetsAt || now - current.at >= settings.intervalMs) {
        run.since = now
        const resumed = await sampleQuota(now, settings.intervalMs)
        if (ctx.signal?.aborted) return
        run.history = resumed ? [resumed.reading] : []
        run.accountId = resumed?.accountId
      } else {
        run.history = [{ ...current, at: now }]
      }
      run.progress = progress()
      if (instruction) {
        return {
          messages: [...event.messages, { role: "user", content: instruction, timestamp: now }],
        }
      }
      return
    }
  })
}
