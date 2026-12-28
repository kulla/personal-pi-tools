import { type ExtensionAPI, readStoredCredential } from "@earendil-works/pi-coding-agent"

import { type UsageReport, UsageError, codexUsage } from "./providers.ts"

const provider = "openai-codex"
const resetFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
})

function formatReport(report: UsageReport): string {
  return [
    report.plan ? `ChatGPT Codex (${report.plan})` : "ChatGPT Codex",
    ...report.windows.map(({ label, usedPercent, resetsAt }) => {
      const remaining = Math.round(100 - Math.min(100, Math.max(0, usedPercent)))
      const reset = resetsAt ? ` (resets ${resetFormat.format(resetsAt)})` : ""
      return `  ${label}: ${remaining}% left${reset}`
    }),
  ].join("\n")
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("usage", {
    description: "Show remaining ChatGPT Codex quota",
    handler: async (args, ctx) => {
      if (!ctx.hasUI) return
      if (args.trim()) {
        ctx.ui.notify("Run /usage without arguments.", "warning")
        return
      }
      if (readStoredCredential(provider)?.type !== "oauth") {
        ctx.ui.notify("No Codex login found. Run /login and choose OpenAI Codex.", "info")
        return
      }

      const auth = await ctx.modelRegistry.getProviderAuth(provider).catch(() => undefined)
      const token = auth?.source === "OAuth" ? auth.auth.apiKey : undefined
      if (!token) {
        ctx.ui.notify("Could not resolve Codex login. Try /login again.", "warning")
        return
      }

      try {
        ctx.ui.notify(formatReport(await codexUsage(token)), "info")
      } catch (error) {
        const message = error instanceof UsageError ? error.message : "Could not read usage."
        ctx.ui.notify(`ChatGPT Codex: ${message}`, "warning")
      }
    },
  })
}
