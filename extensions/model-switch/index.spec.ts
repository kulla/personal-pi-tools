import { test } from "bun:test"
import assert from "node:assert/strict"

import type { ExtensionAPI, ExtensionCommandContext } from "@earendil-works/pi-coding-agent"

import modelSwitch from "./index.ts"

test.each([
  ["luna", "gpt-6-luna", "low"],
  ["terra", "gpt-6.1-terra", "medium"],
  ["sol", "gpt-6.2-sol", "medium"],
  ["astra", "gpt-6.3-astra", "high"],
  ["sonnet", "claude-sonnet-5-6", "medium"],
] as const)(
  "/%s switches to %s with %s thinking and reports model or auth errors",
  async (name, id, expectedThinkingLevel) => {
    const commands = new Map<string, Parameters<ExtensionAPI["registerCommand"]>[1]>()
    let selected: unknown
    let thinkingLevel: string | undefined
    let authenticated = true
    modelSwitch({
      registerCommand(name, command) {
        commands.set(name, command)
      },
      async setModel(model) {
        if (!authenticated) return false
        selected = model
        return true
      },
      setThinkingLevel(level) {
        thinkingLevel = level
      },
    } as ExtensionAPI)

    const command = commands.get(name)
    assert.ok(command)
    const model = { provider: "openai", id }
    const notifications: [string, string | undefined][] = []
    let available = true
    const ctx = {
      modelRegistry: {
        find: (provider: string, modelId: string) =>
          available && provider === model.provider && modelId === model.id ? model : undefined,
      },
      ui: { notify: (message: string, level?: string) => notifications.push([message, level]) },
    } as unknown as ExtensionCommandContext

    await command.handler("", ctx)
    assert.equal(selected, model)
    assert.equal(thinkingLevel, expectedThinkingLevel)
    assert.deepEqual(notifications.pop(), [`Switched to openai/${id}.`, "info"])

    available = false
    await command.handler("", ctx)
    assert.deepEqual(notifications.pop(), [`Model openai/${id} is not available.`, "error"])

    available = true
    authenticated = false
    await command.handler("", ctx)
    assert.deepEqual(notifications.pop(), [`Unable to authenticate openai/${id}.`, "error"])
  },
)
