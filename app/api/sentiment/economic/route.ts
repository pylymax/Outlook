import { NextResponse } from "next/server"
import type { EconomicIndicatorsData } from "@/types/sentiment"
import { getFredObservations, getFredLatest } from "@/lib/fred"
import { scoreEconomic } from "@/lib/scoring"

export async function GET() {
  try {
    // GDP YoY real - use GDPC1 (Real GDP, quarterly, SAAR). Compute YoY %.
    const gdp = await getFredObservations("GDPC1", { limit: "8", sort_order: "desc" })
    const gdpSorted = gdp.sort((a, b) => (a.date < b.date ? -1 : 1))
    const lastGDP = gdpSorted[gdpSorted.length - 1]?.value
    const prevGDP = gdpSorted[gdpSorted.length - 5]?.value // 4 quarters back
    const gdpYoY = prevGDP ? ((lastGDP - prevGDP) / Math.abs(prevGDP)) * 100 : Number.NaN

    // UNRATE (monthly)
    const unrate = await getFredLatest("UNRATE")
    const unemployment = unrate?.value ?? Number.NaN

    // CPI YoY from CPIAUCSL monthly (YoY %)
    const cpi = await getFredObservations("CPIAUCSL", { limit: "24", sort_order: "desc" })
    const cpiSorted = cpi.sort((a, b) => (a.date < b.date ? -1 : 1))
    const lastCPI = cpiSorted[cpiSorted.length - 1]?.value
    const prevCPI = cpiSorted[cpiSorted.length - 13]?.value
    const inflationYoY = prevCPI ? ((lastCPI - prevCPI) / Math.abs(prevCPI)) * 100 : Number.NaN

    // FEDFUNDS (effective fed funds rate)
    const ffr = await getFredLatest("FEDFUNDS")
    const fedFundsRate = ffr?.value ?? Number.NaN

    const snapshot: EconomicIndicatorsData = {
      gdpYoY: isFinite(gdpYoY) ? +gdpYoY.toFixed(2) : Number.NaN,
      unemployment: isFinite(unemployment) ? +unemployment.toFixed(2) : Number.NaN,
      inflationYoY: isFinite(inflationYoY) ? +inflationYoY.toFixed(2) : Number.NaN,
      fedFundsRate: isFinite(fedFundsRate) ? +fedFundsRate.toFixed(2) : Number.NaN,
      updatedAt: new Date().toISOString(),
      score0to100: 50,
      source: "FRED",
    }

    snapshot.score0to100 = scoreEconomic({
      gdpYoY: snapshot.gdpYoY,
      unemployment: snapshot.unemployment,
      inflationYoY: snapshot.inflationYoY,
    })

    return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
