import { NextResponse } from "next/server"
import type { PutCallData } from "@/types/sentiment"
import { scorePutCall } from "@/lib/scoring"

// Try FMP AAII/PutCall if available; fallback to Stooq pc.us CSV
const FMP_API_KEY = process.env.FMP_API_KEY

async function fetchFromFMP(): Promise<{ series: { date: string; value: number }[] } | null> {
  if (!FMP_API_KEY) return null
  // Two possible endpoints; try both
  const urls = [
    `https://financialmodelingprep.com/api/v4/put-call-ratio?apikey=${FMP_API_KEY}`,
    `https://financialmodelingprep.com/api/v4/put-call-ratio-total?apikey=${FMP_API_KEY}`,
  ]
  for (const url of urls) {
    const res = await fetch(url, { cache: "no-store" })
    if (!res.ok) continue
    const arr = (await res.json()) as any[]
    if (!Array.isArray(arr) || arr.length === 0) continue
    // Try common field names: putCallRatio, pcr, value
    const series = arr
      .map((r) => {
        const value = Number(r.putCallRatio ?? r.pcr ?? r.value ?? r.close)
        return { date: r.date ?? r.timestamp ?? r.time ?? r.day, value }
      })
      .filter((p) => p.date && Number.isFinite(p.value))
      .sort((a, b) => (a.date < b.date ? -1 : 1))
    if (series.length > 0) return { series }
  }
  return null
}

async function fetchFromStooq(): Promise<{ series: { date: string; value: number }[] }> {
  // Stooq symbol for total CBOE put/call ratio is pc.us
  const url = "https://stooq.pl/q/d/l/?s=pc.us&i=d"
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) throw new Error(`Stooq pc.us ${res.status}`)
  const text = await res.text()
  const lines = text.trim().split("\n")
  const [header, ...rows] = lines
  const idxDate = header.split(",").indexOf("Date")
  const idxClose = header.split(",").indexOf("Close")
  const series = rows
    .map((row) => {
      const cols = row.split(",")
      return { date: cols[idxDate], value: Number.parseFloat(cols[idxClose]) }
    })
    .filter((p) => p.date && Number.isFinite(p.value))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
  return { series }
}

export async function GET() {
  try {
    let source: PutCallData["source"] = "FMP"
    let data = await fetchFromFMP()
    if (!data) {
      data = await fetchFromStooq()
      source = "Stooq"
    }
    const series = data.series.slice(-180)
    const current = series[series.length - 1]?.value ?? Number.NaN
    const score0to100 = Number.isFinite(current) ? scorePutCall(current) : 50
    const payload: PutCallData = { current, series, score0to100, source }
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
