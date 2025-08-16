import { clamp01, mapTo01, pctChange, clamp, normalize } from "./sentiment-utils"

// Convention: 0 = extreme fear, 100 = extreme greed

export function scorePutCall(currentRatio: number) {
  // Lower ratio => greed, higher => fear. Normalize ~[0.5 .. 1.1]
  const t = 1 - mapTo01(currentRatio, 0.5, 1.1)
  return Math.round(clamp01(t) * 100)
}

export function scoreBreadth(adLineSeries: { date: string; adLine: number }[]) {
  // Use last 30d slope as breadth proxy.
  const n = adLineSeries.length
  if (n < 30) return 50
  const tail = adLineSeries.slice(-30)
  const start = tail[0]!.adLine
  const end = tail[tail.length - 1]!.adLine
  const chg = pctChange(start, end)
  // Map -10% => 0, 0% => 50, +10% => 100
  const t = mapTo01(chg, -10, 10)
  return Math.round(clamp01(t) * 100)
}

export function scoreSurveys(bullish: number, bearish: number) {
  // Bull - Bear => greed, center at 0, clamp ±40
  const spread = bullish - bearish
  const t = mapTo01(spread, -40, 40)
  return Math.round(clamp01(t) * 100)
}

export function scoreCreditSpreads(spreadBps: number) {
  // Wider => fear. Normalize [200..800] bps
  const t = 1 - mapTo01(spreadBps, 200, 800)
  return Math.round(clamp01(t) * 100)
}

export function scoreMomentum(ma50: number, ma200: number) {
  if (!isFinite(ma50) || !isFinite(ma200) || ma200 === 0) return 50
  const rel = (ma50 - ma200) / Math.abs(ma200)
  // -10% => 0, 0% => 50, +10% => 100
  const t = mapTo01(rel * 100, -10, 10)
  return Math.round(clamp01(t) * 100)
}

export function scoreEconomic({
  gdpYoY,
  unemployment,
  inflationYoY,
}: {
  gdpYoY: number
  unemployment: number
  inflationYoY: number
}) {
  // GDP higher => greed [0..5%], Unemployment lower => greed [3..8%], Inflation lower (but not deflation) => greed [1..6%]
  const s1 = mapTo01(gdpYoY, 0, 5)
  const s2 = 1 - mapTo01(unemployment, 3, 8)
  const s3 = 1 - mapTo01(inflationYoY, 1, 6)
  const t = (s1 + s2 + s3) / 3
  return Math.round(clamp01(t) * 100)
}

/**
 * Map gold and oil 30d changes to a 0..100 greed score.
 * - Oil up -> more greed
 * - Gold up -> more fear (so it lowers the score)
 */
export function scoreGoldOil(goldPctChg30d: number, oilPctChg30d: number): number {
  // Assume +/- 20% monthly changes bound the typical range; clamp and normalize.
  const oilGreed01 = normalize(oilPctChg30d, -20, 20) // 0 (oil down) .. 1 (oil up)
  const goldFear01 = normalize(goldPctChg30d, -20, 20) // 0 (gold down) .. 1 (gold up)
  // Convert gold fear to greed impact (inverse)
  const goldGreed01 = 1 - goldFear01

  const weighted = 0.6 * oilGreed01 + 0.4 * goldGreed01
  return Math.round(clamp(weighted * 100, 0, 100))
}

export function scoreFlows(equity: number, bond: number) {
  // Equity positive vs bond negative => greed. Use difference scaled by $bn.
  const bnDiff = (equity - bond) / 1e9
  const t = mapTo01(bnDiff, -20, 20)
  return Math.round(clamp01(t) * 100)
}
