import { NextResponse } from "next/server"
import type { BreadthData } from "@/types/sentiment"
import { scoreBreadth } from "@/lib/scoring"

// Prefer FRED NYSE Advance/Decline Line if available; fallback to Stooq nyad.us
import { getFredObservations } from "@/lib/fred"

async function fetchFromFRED(): Promise<{ series: { date: string; adLine: number }[] } | null> {
  try {
    // NYSE Advance/Decline Line (Not Seasonally Adjusted): ADLINASA
    const obs = await getFredObservations("ADLINASA", {
      observation_start: new Date(Date.now() - 365 * 24 * 3600 * 1000).toISOString().slice(0, 10),
    })
    if (!obs.length) return null
    const series = obs.map((o) => ({ date: o.date, adLine: o.value }))
    return { series }
  } catch {
    return null
  }
}

async function fetchFromStooq(): Promise<{ series: { date: string; adLine: number }[] }> {
  const url = "https://stooq.pl/q/d/l/?s=nyad.us&i=d"
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) throw new Error(`Stooq nyad.us ${res.status}`)
  const text = await res.text()
  const [header, ...rows] = text.trim().split("\n")
  const cols = header.split(",")
  const iDate = cols.indexOf("Date")
  const iClose = cols.indexOf("Close")
  const series = rows
    .map((r) => {
      const c = r.split(",")
      return { date: c[iDate], adLine: Number.parseFloat(c[iClose]) }
    })
    .filter((p) => p.date && Number.isFinite(p.adLine))
  return { series }
}

export async function GET() {
  try {
    let source: BreadthData["source"] = "FRED"
    let data = await fetchFromFRED()
    if (!data) {
      data = await fetchFromStooq()
      source = "Stooq"
    }
    const series = data.series.slice(-240)
    const score0to100 = scoreBreadth(series)
    const payload: BreadthData = { series, score0to100, source }
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
