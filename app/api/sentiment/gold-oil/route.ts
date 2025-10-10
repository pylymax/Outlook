import { NextResponse } from "next/server"
import type { GoldOilData } from "@/types/sentiment"
import { tryFredSeries, hasValidFredKey } from "@/lib/fred"
import { fetchYahooChart, fetchYahooQuotes } from "@/lib/yahoo"
import { formatDate, pctChange, rollingCorrelation, epochToDate } from "@/lib/sentiment-utils"
import { scoreGoldOil } from "@/lib/scoring"

function cutoffDateFromYears(years: number) {
  const d = new Date()
  d.setFullYear(d.getFullYear() - years)
  return formatDate(d)
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const range = (searchParams.get("range") ?? "1Y").toUpperCase() // 1D|1W|1M|1Y|5Y|10Y

  try {
    const fredOk = hasValidFredKey()

    // FRED long-term series (10y baseline) with safe fallbacks. Skip if key invalid.
    const fredStart = cutoffDateFromYears(10)
    const goldFred = fredOk
      ? await tryFredSeries(["GOLDAMGBD228NLBM", "GOLDPMGBD228NLBM"], { observation_start: fredStart })
      : []
    const wtiFred = fredOk ? await tryFredSeries(["DCOILWTICO"], { observation_start: fredStart }) : []
    const brentFred = fredOk ? await tryFredSeries(["DCOILBRENTEU"], { observation_start: fredStart }) : []

    // Yahoo intraday for short ranges and quotes for current
    const shortRange = range === "1D" || range === "1W"
    let goldIntra: { time: number; close: number | null }[] | undefined
    let oilIntra: { time: number; close: number | null }[] | undefined
    let goldQuote: number | null = null
    let oilQuote: number | null = null
    let goldCurr: number | null = null
    let oilCurr: number | null = null
    let goldCurrCcy: string | undefined
    let oilCurrCcy: string | undefined

    if (shortRange) {
      const [goldChart, oilChart] = await Promise.all([
        fetchYahooChart("GC=F", range === "1D" ? "1d" : "5d", range === "1D" ? "1m" : "5m"),
        fetchYahooChart("CL=F", range === "1D" ? "1d" : "5d", range === "1D" ? "1m" : "5m"),
      ])
      goldIntra = goldChart.points
      oilIntra = oilChart.points
      goldQuote = goldChart.last ?? null
      oilQuote = oilChart.last ?? null
      goldCurrCcy = goldChart.currency
      oilCurrCcy = oilChart.currency
    }

    // Quotes (fallback to chart last if needed)
    try {
      const quotes = await fetchYahooQuotes(["GC=F", "CL=F"])
      for (const q of quotes) {
        if (q.symbol === "GC=F") {
          goldCurr = q.price ?? goldQuote ?? null
          goldCurrCcy = q.currency ?? goldCurrCcy
        } else if (q.symbol === "CL=F") {
          oilCurr = q.price ?? oilQuote ?? null
          oilCurrCcy = q.currency ?? oilCurrCcy
        }
      }
    } catch {
      goldCurr = goldQuote ?? null
      oilCurr = oilQuote ?? null
    }

    // Build FRED arrays (or fill from Yahoo 10y as fallback)
    let fredGold = goldFred.map((p) => ({ date: p.date, value: +p.value.toFixed(2) }))
    let fredWti = wtiFred.map((p) => ({ date: p.date, value: +p.value.toFixed(2) }))
    const fredBrent = brentFred.map((p) => ({ date: p.date, value: +p.value.toFixed(2) }))

    if (!fredGold.length) {
      try {
        const y = await fetchYahooChart("GC=F", "10y", "1d")
        fredGold = (y.points ?? [])
          .filter((p) => p.close != null)
          .map((p) => ({ date: epochToDate(p.time), value: p.close as number }))
      } catch {
        // ignore
      }
    }
    if (!fredWti.length) {
      try {
        const y = await fetchYahooChart("CL=F", "10y", "1d")
        fredWti = (y.points ?? [])
          .filter((p) => p.close != null)
          .map((p) => ({ date: epochToDate(p.time), value: p.close as number }))
      } catch {
        // ignore
      }
    }

    const oilForScore = fredWti.length ? fredWti : fredBrent

    // 30d changes (approx 22 obs)
    const goldCurrFred = fredGold.at(-1)?.value ?? null
    const oilCurrFred = oilForScore.at(-1)?.value ?? null
    const goldPrev = fredGold.at(-22)?.value
    const oilPrev = oilForScore.at(-22)?.value
    const goldChg = goldPrev != null && goldCurrFred != null ? pctChange(goldPrev, goldCurrFred) : 0
    const oilChg = oilPrev != null && oilCurrFred != null ? pctChange(oilPrev, oilCurrFred) : 0
    const score0to100 = scoreGoldOil(goldChg, oilChg)

    const correlation90d = rollingCorrelation(fredGold, oilForScore, 90)

    const payload: GoldOilData = {
      gold: { current: goldCurr ?? goldCurrFred ?? null, currency: goldCurrCcy, yahooIntraday: goldIntra },
      oil: { current: oilCurr ?? oilCurrFred ?? null, currency: oilCurrCcy, yahooIntraday: oilIntra },
      fred: { gold: fredGold, wti: fredWti, brent: fredBrent },
      correlation90d,
      score0to100,
      source: hasValidFredKey() ? "FRED+Yahoo" : "Yahoo",
    }

    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } })
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Unknown error" }, { status: 500 })
  }
}
