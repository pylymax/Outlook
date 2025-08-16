import { NextResponse } from "next/server"
import type { MomentumData } from "@/types/sentiment"
import { getDailyAdjusted } from "@/lib/alpha-vantage"
import { rollingSMA } from "@/lib/sentiment-utils"
import { scoreMomentum } from "@/lib/scoring"

export async function GET() {
  try {
    // Use SPY as proxy for market momentum
    const symbol = "SPY"
    const series = await getDailyAdjusted(symbol, "full")
    const closes = series.map((p) => p.close)
    const ma50v = rollingSMA(closes, 50)
    const ma200v = rollingSMA(closes, 200)

    const ma50 = series.map((p, i) => ({ date: p.date, value: ma50v[i] }))
    const ma200 = series.map((p, i) => ({ date: p.date, value: ma200v[i] }))

    const last = series.length - 1
    const m50 = ma50v[last]
    const m200 = ma200v[last]
    const crossover =
      isFinite(m50) && isFinite(m200) ? (m50 > m200 ? "bullish" : m50 < m200 ? "bearish" : "none") : "none"

    const score0to100 = scoreMomentum(m50, m200)

    const payload: MomentumData = {
      symbol,
      priceSeries: series.map((p) => ({ date: p.date, close: p.close })),
      ma50,
      ma200,
      crossover,
      score0to100,
      source: "AlphaVantage",
    }
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
