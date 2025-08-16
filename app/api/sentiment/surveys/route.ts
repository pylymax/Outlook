import { NextResponse } from "next/server"
import type { SurveyData } from "@/types/sentiment"
import { scoreSurveys } from "@/lib/scoring"

const FMP_API_KEY = process.env.FMP_API_KEY

export async function GET() {
  try {
    if (!FMP_API_KEY) throw new Error("Missing FMP_API_KEY")
    // AAII sentiment weekly
    const url = `https://financialmodelingprep.com/api/v4/aaii?apikey=${FMP_API_KEY}`
    const res = await fetch(url, { cache: "no-store" })
    if (!res.ok) throw new Error(`FMP AAII ${res.status}`)
    const arr = (await res.json()) as any[]
    const history = arr
      .map((r) => ({
        date: r["survey_date"] ?? r["date"],
        bullish: Number(r["bullish"]),
        bearish: Number(r["bearish"]),
        neutral: Number(r["neutral"]),
      }))
      .filter((p) => p.date && [p.bullish, p.bearish, p.neutral].every((v) => Number.isFinite(v)))
      .sort((a, b) => (a.date < b.date ? -1 : 1))
    const last = history[history.length - 1]
    if (!last) throw new Error("No AAII data")
    const score0to100 = scoreSurveys(last.bullish, last.bearish)
    const payload: SurveyData = {
      bullish: last.bullish,
      bearish: last.bearish,
      neutral: last.neutral,
      history,
      score0to100,
      source: "FMP",
    }
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
