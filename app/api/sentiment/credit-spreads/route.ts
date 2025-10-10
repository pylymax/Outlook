import { NextResponse } from "next/server"
import type { CreditSpreadsData } from "@/types/sentiment"
import { getFredObservations } from "@/lib/fred"
import { scoreCreditSpreads } from "@/lib/scoring"

// Use effective yields as proxy and compute HY - IG spread (in bps)
export async function GET() {
  try {
    const start = new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().slice(0, 10)
    // HY Effective Yield: BAMLH0A0HYM2EY
    const hy = await getFredObservations("BAMLH0A0HYM2EY", { observation_start: start })
    // IG (Corporate Master) Effective Yield: BAMLC0A0CMEY
    const ig = await getFredObservations("BAMLC0A0CMEY", { observation_start: start })
    // Align by date
    const mapIG = new Map(ig.map((p) => [p.date, p.value]))
    const series = hy
      .map((p) => {
        const igv = mapIG.get(p.date)
        if (!Number.isFinite(igv as number)) return null
        const spreadPct = p.value - (igv as number) // percentage points
        return { date: p.date, value: +(spreadPct * 100).toFixed(1) } // bps
      })
      .filter(Boolean) as { date: string; value: number }[]
    const spreadBps = series[series.length - 1]?.value ?? Number.NaN
    const score0to100 = Number.isFinite(spreadBps) ? scoreCreditSpreads(spreadBps) : 50
    const payload: CreditSpreadsData = { spreadBps, series, score0to100, source: "FRED" }
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
