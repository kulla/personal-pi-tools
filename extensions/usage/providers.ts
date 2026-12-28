// Codex endpoint and response mapping adapted from Samarth Saxena's pi-lean-usage.
// See LICENSE in this directory.

type UsageWindow = { label: string; usedPercent: number; resetsAt?: Date }
export type UsageReport = { plan?: string; windows: UsageWindow[] }

export class UsageError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function chatgptAccountId(token: string): string {
  try {
    const payload = token.split(".")[1]
    if (payload) {
      // Only extract routing metadata; the server validates the credential.
      const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"))
      const auth = isRecord(claims) ? claims["https://api.openai.com/auth"] : undefined
      const id = isRecord(auth) ? auth.chatgpt_account_id : undefined
      if (typeof id === "string" && /^[a-zA-Z0-9_-]+$/.test(id)) return id
    }
  } catch {
    // Do not surface token contents in the notification.
  }
  throw new UsageError("Codex login has no account ID. Try /login again.")
}

async function getUsage(token: string): Promise<unknown> {
  const accountId = chatgptAccountId(token)
  const signal = AbortSignal.timeout(15_000)
  try {
    const response = await fetch("https://chatgpt.com/backend-api/wham/usage", {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        "chatgpt-account-id": accountId,
      },
      redirect: "error",
      signal,
    })
    if (response.status === 401 || response.status === 403) {
      throw new UsageError("Login rejected. Try /login again.")
    }
    if (response.status === 429) throw new UsageError("Rate limited. Try again later.")
    if (!response.ok) throw new UsageError(`Usage request failed (HTTP ${response.status}).`)
    return await response.json()
  } catch (error) {
    if (error instanceof UsageError) throw error
    if (signal.aborted) throw new UsageError("Usage request timed out.")
    if (error instanceof SyntaxError) throw new UsageError("Unexpected usage response.")
    throw new UsageError("Could not reach the usage endpoint.")
  }
}

function windowLabel(seconds: unknown, fallback: string): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) return fallback
  if (seconds === 604_800) return "Weekly"
  if (seconds >= 86_400) return `${Math.round(seconds / 86_400)}d`
  if (seconds >= 3600) return `${Math.round(seconds / 3600)}h`
  return `${Math.max(1, Math.round(seconds / 60))}m`
}

export async function codexUsage(token: string): Promise<UsageReport> {
  const data = await getUsage(token)
  if (!isRecord(data) || !isRecord(data.rate_limit))
    throw new UsageError("Unexpected usage response.")

  const windows: UsageWindow[] = []
  for (const [key, fallback] of [
    ["primary_window", "Primary"],
    ["secondary_window", "Secondary"],
  ] as const) {
    const window = data.rate_limit[key]
    if (
      !isRecord(window) ||
      typeof window.used_percent !== "number" ||
      !Number.isFinite(window.used_percent)
    ) {
      continue
    }
    const date = typeof window.reset_at === "number" ? new Date(window.reset_at * 1000) : undefined
    windows.push({
      label: windowLabel(window.limit_window_seconds, fallback),
      usedPercent: window.used_percent,
      resetsAt: date && !Number.isNaN(date.getTime()) ? date : undefined,
    })
  }
  if (!windows.length) throw new UsageError("No quota windows in the usage response.")
  const plan =
    typeof data.plan_type === "string" && /^[a-zA-Z0-9_-]{1,32}$/.test(data.plan_type)
      ? data.plan_type
      : undefined
  return { plan, windows }
}
