import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"

export default function (pi: ExtensionAPI) {
  for (const [command, modelId, thinkingLevel] of [
    ["luna", "gpt-6-luna", "low"],
    ["terra", "gpt-6.1-terra", "medium"],
    ["sol", "gpt-6.2-sol", "medium"],
    ["astra", "gpt-6.3-astra", "high"],
    ["sonnet", "claude-sonnet-5-6", "medium"],
  ] as const) {
    const provider = "openai"
    const modelRef = `${provider}/${modelId}`

    pi.registerCommand(command, {
      description: `Switch to ${modelRef}`,
      handler: async (_args, ctx) => {
        const model = ctx.modelRegistry.find(provider, modelId)
        if (!model) {
          ctx.ui.notify(`Model ${modelRef} is not available.`, "error")
          return
        }

        if (!(await pi.setModel(model))) {
          ctx.ui.notify(`Unable to authenticate ${modelRef}.`, "error")
          return
        }

        pi.setThinkingLevel(thinkingLevel)
        ctx.ui.notify(`Switched to ${modelRef}.`, "info")
      },
    })
  }
}
