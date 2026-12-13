import type { Stats } from "node:fs"
import { readdir, stat } from "node:fs/promises"
import { homedir } from "node:os"
import { resolve } from "node:path"

import type { ImageContent, TextContent, ToolCall } from "@earendil-works/pi-ai"
import {
  createReadTool,
  type ExtensionAPI,
  type SessionProjection,
} from "@earendil-works/pi-coding-agent"

const REFERENCE_PATTERN = /(?<![\w@/:\\])@([^\s"'`<>]+)/gu
const TRAILING_PUNCTUATION = /[.,;:!?\])}]+$/gu
const MAX_ERROR_LENGTH = 200
const MAX_DIRECTORY_ENTRIES = 200

export default function (pi: ExtensionAPI) {
  pi.on("before_agent_start", async (event, ctx) => {
    if (event.messageType !== "user") return
    const paths = new Map<string, string>()
    for (const path of parseReferences(event.prompt)) {
      const absolutePath = resolveReference(ctx.cwd, path)
      if (!paths.has(absolutePath)) paths.set(absolutePath, path)
    }
    if (paths.size === 0) return

    const covered = getCoverage(ctx.cwd, ctx.sessionManager.buildSessionProjection())
    const read = createReadTool(ctx.cwd)
    const files = await Promise.all(
      [...paths].map(async ([absolutePath, path]) => {
        const header: TextContent = { type: "text", text: `File: ${path}\n` }
        const content: (TextContent | ImageContent)[] = [header]

        try {
          ctx.signal?.throwIfAborted()
          const info = await stat(absolutePath).catch(() => undefined)
          if (info && isCovered(covered.get(absolutePath), info)) return

          if (info?.isDirectory()) {
            header.text = `Directory: ${path}\n`
            const listing = await listDirectory(absolutePath)
            ctx.signal?.throwIfAborted()
            content.push({ type: "text", text: listing })
          } else {
            const result = await read.execute("auto-read", { path }, ctx.signal)
            content.push(...result.content)
          }
          return { content, absolutePath, version: info && fileVersion(info) }
        } catch (error) {
          content.push({ type: "text", text: `[Unable to read: ${formatError(error)}]` })
          return { content, absolutePath, version: undefined }
        }
      }),
    )

    const content: (TextContent | ImageContent)[] = []
    const versions: [string, string][] = []
    for (const file of files) {
      if (!file) continue
      if (content.length > 0) content.push({ type: "text", text: "\n\n" })
      content.push(...file.content)
      if (file.version !== undefined) versions.push([file.absolutePath, file.version])
    }
    if (content.length === 0) return
    return { message: { customType: "file-context", content, display: false, details: versions } }
  })
}

type Coverage = { version: string } | { directory: boolean; timestamp: number }

function getCoverage(cwd: string, projection: SessionProjection): Map<string, Coverage> {
  const covered = new Map<string, Coverage>()
  const calls = new Map<string, { call: ToolCall; timestamp: number }>()

  for (const { sourceEntry, messages } of projection.entries) {
    const [message] = messages
    if (!message) continue

    if (sourceEntry.type === "custom_message" && message.role === "custom") {
      // Replaced content no longer proves that the original attachment is visible.
      if (message.customType !== "file-context" || message.content !== sourceEntry.content) continue
      const details: unknown = message.details
      if (!Array.isArray(details)) continue
      for (const item of details) {
        if (Array.isArray(item)) {
          const [path, version]: unknown[] = item
          if (typeof path === "string" && typeof version === "string") {
            covered.set(path, { version })
          }
        }
      }
      continue
    }

    if (sourceEntry.type !== "message" || message !== sourceEntry.message) continue
    if (message.role === "assistant") {
      for (const block of message.content) {
        if (block.type === "toolCall")
          calls.set(block.id, { call: block, timestamp: message.timestamp })
      }
    } else if (message.role === "toolResult") {
      const pending = calls.get(message.toolCallId)
      calls.delete(message.toolCallId)
      if (!pending || message.isError || pending.call.name !== message.toolName) continue

      const { name, arguments: args } = pending.call
      const path = typeof args.path === "string" ? args.path : name === "ls" ? "." : undefined
      if (path === undefined) continue
      const absolutePath = resolveReference(cwd, path)
      if (name === "edit") {
        covered.delete(absolutePath)
      } else if (name === "write" && typeof args.content === "string") {
        covered.set(absolutePath, { directory: false, timestamp: message.timestamp })
      } else if (
        args.limit === undefined &&
        (name === "ls" || (name === "read" && (args.offset === undefined || args.offset === 1)))
      ) {
        // Use the call's timestamp: a parallel mutation may finish before the result is recorded.
        covered.set(absolutePath, { directory: name === "ls", timestamp: pending.timestamp })
      }
    }
  }
  return covered
}

function resolveReference(cwd: string, path: string): string {
  return resolve(cwd, path === "~" || path.startsWith("~/") ? homedir() + path.slice(1) : path)
}

function fileVersion(info: Stats): string {
  return `${info.dev}:${info.ino}:${info.size}:${info.mtimeMs}:${info.ctimeMs}`
}

function isCovered(coverage: Coverage | undefined, info: Stats): boolean {
  if (!coverage) return false
  if ("version" in coverage) return coverage.version === fileVersion(info)
  return (
    coverage.directory === info.isDirectory() &&
    Math.floor(Math.max(info.mtimeMs, info.ctimeMs)) <= coverage.timestamp
  )
}

export function parseReferences(prompt: string): string[] {
  const paths = new Set<string>()

  for (const match of prompt.matchAll(REFERENCE_PATTERN)) {
    const path = match[1]?.replace(TRAILING_PUNCTUATION, "")
    if (
      !path ||
      path.startsWith("@") ||
      /^[a-z][a-z\d+.-]*:\/\//iu.test(path) ||
      /[*?{}[\]]/u.test(path)
    ) {
      continue
    }

    paths.add(path)
  }

  return [...paths]
}

async function listDirectory(path: string): Promise<string> {
  const entries = await readdir(path, { withFileTypes: true })
  entries.sort(
    (a, b) => Number(b.isDirectory()) - Number(a.isDirectory()) || a.name.localeCompare(b.name),
  )

  if (entries.length === 0) return "(empty directory)"

  const lines = entries
    .slice(0, MAX_DIRECTORY_ENTRIES)
    .map((entry) => `${entry.name}${entry.isDirectory() ? "/" : ""}`)
  if (entries.length > MAX_DIRECTORY_ENTRIES) {
    lines.push(`[Truncated: showing ${MAX_DIRECTORY_ENTRIES} of ${entries.length} entries]`)
  }
  return lines.join("\n")
}

function formatError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  const singleLine = message.replace(/\s+/gu, " ").trim()
  if (singleLine.length <= MAX_ERROR_LENGTH) return singleLine
  return `${singleLine.slice(0, MAX_ERROR_LENGTH - 1)}…`
}
