import { NextResponse } from "next/server"
import type { AssetFlowsData } from "@/types/sentiment"
import { getDailyAdjusted } from "@/lib/alpha-vantage"
import { scoreFlows } from "@/lib/scoring"

// Proxy asset flows using dollar-volume momentum:
// flow ≈ sign(price change) * (close * volume)
// Symbols: SPY (equity), TLT (bond), DBC (broad commodities)
export async function GET() {
  try {
    const [spy, tlt, dbc] = await Promise.all([
      getDailyAdjusted("SPY", "compact"),
      getDailyAdjusted("TLT", "compact"),
      getDailyAdjusted("DBC", "compact"),
    ])

    function computeFlow(series: { date: string; close: number; volume: number }[]) {
      const points = []
      for (let i = 1; i < series.length; i++) {
        const prev = series[i - 1]
        const cur = series[i]
        const sign = cur.close >= prev.close ? 1 : -1
        const flow = sign * cur.close * cur.volume
        points.push({ date: cur.date, value: flow })
      }
      return points
    }

    const eqFlow = computeFlow(spy)
    const bnFlow = computeFlow(tlt)
    const cmFlow = computeFlow(dbc)

    // Align by date
    const dates = Array.from(new Set([...eqFlow, ...bnFlow, ...cmFlow].map((p) => p.date))).sort()

    const series = dates.map((d) => ({
      date: d,
      equityFlow: eqFlow.find((p) => p.date === d)?.value ?? 0,
      bondFlow: bnFlow.find((p) => p.date === d)?.value ?? 0,
      commodityFlow: cmFlow.find((p) => p.date === d)?.value ?? 0,
    }))

    const last = series[series.length - 1]!
    const score0to100 = scoreFlows(last.equityFlow, last.bondFlow)

    const payload: AssetFlowsData = {
      equityFlow: last.equityFlow,
      bondFlow: last.bondFlow,
      commodityFlow: last.commodityFlow,
      series,
      score0to100,
      source: "AlphaVantage",
    }
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
