const minute = 60_000
// Computing remaining quota (100 - used) can round a decimal boundary by a few ulps.
const rounding = 100 * Number.EPSILON
const defaults = [
  { windowMinutes: 10, percentagePoints: 5 },
  { windowMinutes: 30, percentagePoints: 10 },
]

type Threshold = (typeof defaults)[number]
export type QuotaLimits = { thresholds: Threshold[]; lowRemainingPercent: number | null }
export type QuotaReading = { at: number; resetsAt: number; remaining: number }

export function quotaSettings(value: unknown) {
  if (!value || typeof value !== "object" || !("enabled" in value) || value.enabled !== true) return

  const interval = "sampleIntervalSeconds" in value ? value.sampleIntervalSeconds : undefined
  const low = "lowRemainingPercent" in value ? value.lowRemainingPercent : undefined
  const thresholds = "thresholds" in value ? value.thresholds : undefined
  return {
    intervalMs:
      typeof interval === "number" && Number.isFinite(interval)
        ? Math.max(60, interval) * 1000
        : minute,
    lowRemainingPercent: low === null || inRange(low, 0, 100) ? low : 15,
    thresholds: Array.isArray(thresholds) ? thresholds.filter(isThreshold) : defaults,
  }
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && value >= min && value <= max
}

function isThreshold(value: unknown): value is Threshold {
  return (
    !!value &&
    typeof value === "object" &&
    "windowMinutes" in value &&
    inRange(value.windowMinutes, Number.MIN_VALUE, 300) &&
    "percentagePoints" in value &&
    inRange(value.percentagePoints, Number.MIN_VALUE, 100)
  )
}

// Only the latest observation can trigger a checkpoint. Return the comparison reading
// for the dialog, plus enough history to check the next observation.
export function observeQuota(history: QuotaReading[], current: QuotaReading, limits: QuotaLimits) {
  const previous = history.at(-1)
  if (!previous || previous.resetsAt !== current.resetsAt) return { history: [current] }
  if (current.at <= previous.at) return { history }

  const low = limits.lowRemainingPercent
  let from =
    low !== null && previous.remaining > low + rounding && current.remaining <= low + rounding
      ? previous
      : undefined
  const lookback = Math.max(0, ...limits.thresholds.map((threshold) => threshold.windowMinutes))
  const recent = history.filter((reading) => current.at - reading.at <= lookback * minute)
  for (const { windowMinutes, percentagePoints } of limits.thresholds) {
    from ??= recent.find((reading) => {
      const drop = reading.remaining - current.remaining
      return (
        current.at - reading.at <= windowMinutes * minute &&
        drop > 0 &&
        drop + rounding >= percentagePoints
      )
    })
  }
  return { history: [...recent, current], from }
}
