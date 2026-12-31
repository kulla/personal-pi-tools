import { expect, test } from "bun:test"

import { type QuotaReading, observeQuota, quotaSettings } from "./quota.ts"

const minute = 60_000
const limits = {
  thresholds: [
    { windowMinutes: 10, percentagePoints: 5 },
    { windowMinutes: 30, percentagePoints: 10 },
  ],
  lowRemainingPercent: 15,
}

function reading(minutes: number, remaining: number, resetMinutes = 300): QuotaReading {
  return { at: minutes * minute, remaining, resetsAt: resetMinutes * minute }
}

test("rapid consumption uses a rolling window and includes the exact boundaries", () => {
  const start = reading(0, 70)
  const within = reading(20, 66)
  const history = [start, within]

  expect(observeQuota(history, reading(30, 61), limits).from).toEqual(within)
  expect(observeQuota(history, reading(30, 61.01), limits).from).toBeUndefined()
  expect(observeQuota(history, reading(30.01, 61), limits).from).toBeUndefined()
})

test("an exact five-point drop still qualifies when the endpoint reports decimals", () => {
  const start = reading(0, 100 - 31.4)

  expect(observeQuota([start], reading(1, 100 - 36.4), limits).from).toEqual(start)
})

test("sustained consumption needs an observed 10-point drop within 30 minutes", () => {
  const start = reading(5, 65)
  const history = [start, reading(20, 61), reading(30, 57)]

  expect(observeQuota(history, reading(35, 55), limits).from).toEqual(start)
  expect(observeQuota(history, reading(35, 55.01), limits).from).toBeUndefined()
  expect(observeQuota(history, reading(35.01, 55), limits).from).toBeUndefined()
})

test("low quota triggers on crossing, not on the baseline or while staying low", () => {
  const crossed = observeQuota([reading(0, 16)], reading(1, 15), limits)

  expect(crossed.from).toEqual(reading(0, 16))
  expect(observeQuota([], reading(1, 15), limits).from).toBeUndefined()
  expect(observeQuota(crossed.history, reading(2, 14), limits).from).toBeUndefined()
  expect(observeQuota([reading(2, 16)], reading(3, 14), limits).from).toEqual(reading(2, 16))
})

test("overlapping conditions produce one comparison and a new baseline clears the old drop", () => {
  const current = reading(1, 15)
  const checkpoint = observeQuota([reading(0, 26)], current, limits)

  expect(checkpoint.from).toEqual(reading(0, 26))
  expect(observeQuota(checkpoint.history, current, limits).from).toBeUndefined()
  const resumed = reading(8, 15)
  expect(observeQuota([resumed], reading(9, 14), limits).from).toBeUndefined()
  expect(observeQuota([resumed], reading(9, 10), limits).from).toEqual(resumed)
})

test("a quota-window reset discards previous readings even when remaining quota is lower", () => {
  const baseline = reading(300, 12, 600)
  const reset = observeQuota([reading(299, 40)], baseline, limits)

  expect(reset).toEqual({ history: [baseline] })
  expect(observeQuota(reset.history, reading(301, 7, 600), limits).from).toEqual(baseline)
})

test("monitoring is opt-in and each type of threshold can be omitted", () => {
  expect(quotaSettings({ enabled: false })).toBeUndefined()
  expect(quotaSettings({ enabled: true })).toEqual({ ...limits, intervalMs: minute })
  const thresholds = [{ windowMinutes: 30, percentagePoints: 10 }]
  expect(
    quotaSettings({
      enabled: true,
      sampleIntervalSeconds: 1,
      thresholds,
      lowRemainingPercent: null,
    }),
  ).toEqual({ intervalMs: minute, thresholds, lowRemainingPercent: null })
})
