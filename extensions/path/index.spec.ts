import { onTestFinished, test } from "bun:test"
import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, symlink, utimes, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import type { AssistantMessage, ToolCall } from "@earendil-works/pi-ai"
import {
  type BeforeAgentStartEvent,
  type BeforeAgentStartEventResult,
  type ExtensionAPI,
  type ExtensionContext,
  type ExtensionHandler,
  SessionManager,
} from "@earendil-works/pi-coding-agent"

import pathExtension from "./index.ts"

async function runPrompt(prompt: string, cwd: string, sessionManager: SessionManager) {
  let handler: ExtensionHandler<BeforeAgentStartEvent, BeforeAgentStartEventResult> | undefined
  pathExtension({
    on(_event: string, callback: typeof handler) {
      handler = callback
    },
  } as unknown as ExtensionAPI)
  assert.ok(handler)
  const result = await handler(
    { messageType: "user", prompt } as BeforeAgentStartEvent,
    { cwd, sessionManager } as unknown as ExtensionContext,
  )
  return result?.message
}

async function attach(prompt: string, cwd: string, session = SessionManager.inMemory(cwd)) {
  const message = await runPrompt(prompt, cwd, session)
  assert.ok(message)
  assert.equal(message.customType, "file-context")
  assert.equal(message.display, false)
  assert.ok(Array.isArray(message.content))
  session.appendCustomMessageEntry(
    message.customType,
    message.content,
    message.display,
    message.details,
  )
  return message.content.map((part) => (part.type === "text" ? part.text : "")).join("")
}

function recordTool(
  session: SessionManager,
  name: string,
  args: ToolCall["arguments"],
  output: string,
  isError = false,
) {
  const id = `call-${session.getEntries().length}`
  const timestamp = Date.now()
  const assistant: AssistantMessage = {
    role: "assistant",
    content: [{ type: "toolCall", id, name, arguments: args }],
    api: "openai-responses",
    provider: "openai",
    model: "test-model",
    usage: {
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
      totalTokens: 0,
      cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
    },
    stopReason: "toolUse",
    timestamp,
  }
  session.appendMessage(assistant)
  return session.appendMessage({
    role: "toolResult",
    toolCallId: id,
    toolName: name,
    content: [{ type: "text", text: output }],
    isError,
    timestamp,
  })
}

test("custom-message runs do not load file references", async () => {
  let handler: ExtensionHandler<BeforeAgentStartEvent, BeforeAgentStartEventResult> | undefined
  pathExtension({
    on(_event: string, callback: typeof handler) {
      handler = callback
    },
  } as unknown as ExtensionAPI)
  assert.ok(handler)
  const result = await handler(
    { messageType: "custom", message: { content: "@missing" } } as BeforeAgentStartEvent,
    {} as ExtensionContext,
  )
  assert.equal(result, undefined)
})

async function fixture() {
  const cwd = await mkdtemp(join(tmpdir(), "pi-path-test-"))
  onTestFinished(() => rm(cwd, { recursive: true, force: true }))
  return cwd
}

test("directory listings are shallow, directories-first, and include dotfiles", async () => {
  const cwd = await fixture()
  await mkdir(join(cwd, "attached", "z-dir"), { recursive: true })
  await mkdir(join(cwd, "attached", "a-dir"))
  await writeFile(join(cwd, "attached", "z-dir", "nested.txt"), "nested secret")
  await writeFile(join(cwd, "attached", "b.txt"), "file secret")
  await writeFile(join(cwd, "attached", ".hidden"), "hidden secret")
  await symlink("z-dir", join(cwd, "attached", "link"))
  await symlink("missing", join(cwd, "attached", "broken"))

  assert.equal(
    await attach("@attached/", cwd),
    "Directory: attached/\na-dir/\nz-dir/\n.hidden\nb.txt\nbroken\nlink",
  )
})

test("empty directories and absolute directory symlinks work", async () => {
  const cwd = await fixture()
  await mkdir(join(cwd, "empty"))
  const link = join(cwd, "link")
  await symlink("empty", link)
  assert.equal(await attach(`@${link}`, cwd), `Directory: ${link}\n(empty directory)`)
})

test("directory listings stop at 200 entries and report truncation", async () => {
  const cwd = await fixture()
  await Promise.all(
    Array.from({ length: 201 }, (_, i) =>
      writeFile(join(cwd, `entry-${String(i).padStart(3, "0")}`), "secret"),
    ),
  )
  const lines = (await attach("@./", cwd)).split("\n")
  assert.equal(lines.length, 202)
  assert.equal(lines[200], "entry-199")
  assert.equal(lines[201], "[Truncated: showing 200 of 201 entries]")
})

test("mixed references preserve order, deduplicate, and isolate errors", async () => {
  const cwd = await fixture()
  await writeFile(join(cwd, "file.txt"), "file contents")
  await mkdir(join(cwd, "empty"))
  const output = await attach("@file.txt @missing @empty @./file.txt", cwd)
  assert.match(output, /^File: file.txt\nfile contents\n\nFile: missing\n/)
  assert.match(output, /\[Unable to read: .*\]\n\nDirectory: empty\n\(empty directory\)$/)
  assert.equal(output.split("File: file.txt").length, 2)
})

test("unchanged attachments are skipped until they leave active context", async () => {
  const cwd = await fixture()
  const session = SessionManager.inMemory(cwd)
  await writeFile(join(cwd, "file.txt"), "file contents")
  await mkdir(join(cwd, "empty"))

  await attach("@file.txt @empty/", cwd, session)
  assert.equal(await runPrompt("@./file.txt @empty", cwd, session), undefined)

  session.appendCompaction("Earlier files were discussed", null, 100)
  assert.equal(await attach("@file.txt", cwd, session), "File: file.txt\nfile contents")
})

test("replaced attachments no longer suppress reattachment", async () => {
  const cwd = await fixture()
  const session = SessionManager.inMemory(cwd)
  await writeFile(join(cwd, "file.txt"), "file contents")
  await attach("@file.txt", cwd, session)
  const entry = session.getLeafEntry()
  assert.ok(entry)
  session.appendContextEdit(entry.id, { content: "File was mentioned" })

  assert.equal(await attach("@file.txt", cwd, session), "File: file.txt\nfile contents")
})

test("full reads and writes count, but an edit makes a new attachment necessary", async () => {
  const cwd = await fixture()
  const session = SessionManager.inMemory(cwd)
  const path = join(cwd, "file.txt")
  await writeFile(path, "original")
  recordTool(session, "read", { path }, "original")
  assert.equal(await runPrompt("@file.txt", cwd, session), undefined)

  await writeFile(path, "edited")
  recordTool(
    session,
    "edit",
    { path: "file.txt", edits: [{ oldText: "original", newText: "edited" }] },
    "Edited file.txt",
  )
  assert.equal(await attach("@file.txt", cwd, session), "File: file.txt\nedited")

  await writeFile(path, "rewritten")
  recordTool(
    session,
    "write",
    { path: "file.txt", content: "rewritten" },
    "Successfully wrote to file.txt",
  )
  assert.equal(await runPrompt("@file.txt", cwd, session), undefined)
})

test("partial and failed reads do not suppress a full attachment", async () => {
  const cwd = await fixture()
  const session = SessionManager.inMemory(cwd)
  await writeFile(join(cwd, "partial.txt"), "one\ntwo")
  await writeFile(join(cwd, "failed.txt"), "readable now")
  recordTool(session, "read", { path: "partial.txt", offset: 2 }, "two")
  recordTool(session, "read", { path: "failed.txt" }, "Error", true)

  assert.equal(
    await attach("@partial.txt @failed.txt", cwd, session),
    "File: partial.txt\none\ntwo\n\nFile: failed.txt\nreadable now",
  )
})

test("directory listings refresh for new children, not edits to existing children", async () => {
  const cwd = await fixture()
  const session = SessionManager.inMemory(cwd)
  await writeFile(join(cwd, "existing.txt"), "original")
  recordTool(session, "ls", {}, "existing.txt")

  await writeFile(join(cwd, "existing.txt"), "edited")
  assert.equal(await runPrompt("@./", cwd, session), undefined)

  await writeFile(join(cwd, "new.txt"), "new child")
  const changedAt = new Date(Date.now() + 1000)
  await utimes(cwd, changedAt, changedAt)
  assert.equal(await attach("@./", cwd, session), "Directory: ./\nexisting.txt\nnew.txt")
})
