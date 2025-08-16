import { NextResponse } from "next/server"

type YahooChartResponse = {
  chart?: {
    result?: Array<{
      meta?: {
        regularMarketPrice?: number
        previousClose?: number
        symbol?: string
        currency?: string
        exchangeName?: string
      }
      timestamp?: number[]
      indicators?: {
        quote?: Array<{
          open?: (number | null)[]
          high?: (number | null)[]
          low?: (number | null)[]
          close?: (number | null)[]
          volume?: (number | null)[]
        }>
      }
    }>
    error?: unknown
  }
}

type SymbolResult = {
  symbol: string
  currentPrice: number | null
  change: number | null
  percentChange: number | null
  lastUpdated: number | null
  sparkline?: {
    timestamps: number[]
    close: number[]
  } | null
  error?: string
  source: "yahoo-chart"
}

const YAHOO_BASE = "https://query1.finance.yahoo.com/v8/finance/chart"
const SYMBOLS = ["^VIX", "^VIX9D", "^VIX3M", "^VXMT", "^VVIX", "^SKEW"] as const

export const revalidate = 60 // App Router route-level caching [^2]

// In-memory last-good cache for graceful fallback
let LAST_GOOD:
  | {
      payload: Record<string, SymbolResult>
      ts: number
    }
  | null = null

function yahooChartUrl(symbol: string, range: string, interval: string) {
  const params = new URLSearchParams({
    range,
    interval,
    includePrePost: "false",
  })
  return `${YAHOO_BASE}/${encodeURIComponent(symbol)}?${params.toString()}`
}

async function fetchYahoo(symbol: string, range: string, interval: string, signal?: AbortSignal) {
  const url = yahooChartUrl(symbol, range, interval)
  const res = await fetch(url, {
    next: { revalidate: 60 }, // upstream revalidate [^2]
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; vix-dashboard/1.0; +https://vercel.com)",
      Accept: "application/json,text/*;q=0.9",
    },
    signal,
  })

  // Proactively guard against non-JSON replies (e.g., HTML error pages)
  const contentType = res.headers.get("content-type") || ""
  const isJson = contentType.includes("application/json")

  if (!res.ok) {
    const body = isJson ? await res.text() : await res.text()
    throw new Error(
      `Yahoo fetch failed ${symbol} ${range}/${interval}: ${res.status} ${res.statusText}; body=${body.slice(0, 200)}`,
    )
  }

  if (!isJson) {
    const textBody = await res.text()
    throw new Error(
      `Yahoo returned non-JSON for ${symbol} ${range}/${interval}. content-type=${contentType}; body=${textBody.slice(
        0,
        200,
      )}`,
    )
  }

  const json = (await res.json()) as YahooChartResponse
  if (!json?.chart || json.chart.error) {
    throw new Error(`Yahoo chart.error ${symbol}: ${JSON.stringify(json.chart?.error)}`)
  }
  const result = json.chart.result?.[0]
  if (!result) {
    throw new Error(`Yahoo response missing chart.result[0] for ${symbol}`)
  }
  return result
}

function computeChange(current: number | null | undefined, previous: number | null | undefined) {
  if (current == null || previous == null) return { change: null, percentChange: null }
  const chg = current - previous
  const pct = previous !== 0 ? (chg / previous) * 100 : null
  return {
    change: Math.round(chg * 100) / 100,
    percentChange: pct == null ? null : Math.round(pct * 100) / 100,
  }
}

function pickNumber(n: unknown): number | null {
  return typeof n === "number" && Number.isFinite(n) ? n : null
}

function extractDailyMetrics(daily: Awaited<ReturnType<typeof fetchYahoo>>) {
  const meta = daily.meta ?? {}
  const timestamps = daily.timestamp ?? []
  const quote = daily.indicators?.quote?.[0]
  const closes = (quote?.close ?? []) as Array<number | null | undefined>

  let currentPrice: number | null = null
  let previous: number | null = null
  let lastUpdated: number | null = null

  if (closes && closes.length >= 1) {
    const last = pickNumber(closes[closes.length - 1])
    currentPrice = last
    lastUpdated = timestamps && timestamps.length ? timestamps[timestamps.length - 1] : Math.floor(Date.now() / 1000)
    if (closes.length >= 2) {
      previous = pickNumber(closes[closes.length - 2])
    }
  }

  // Fallbacks
  if (currentPrice == null) currentPrice = pickNumber(meta.regularMarketPrice)
  if (previous == null) previous = pickNumber(meta.previousClose)
  if (lastUpdated == null) lastUpdated = Math.floor(Date.now() / 1000)

  const { change, percentChange } = computeChange(currentPrice, previous)
  return { currentPrice, change, percentChange, lastUpdated }
}

function extractIntradaySparkline(intraday: Awaited<ReturnType<typeof fetchYahoo>>) {
  const timestamps = intraday.timestamp ?? []
  const quote = intraday.indicators?.quote?.[0]
  const closes = (quote?.close ?? []) as Array<number | null | undefined>

  if (!timestamps?.length || !closes?.length) return null
  const ts: number[] = []
  const cl: number[] = []
  for (let i = 0; i < Math.min(timestamps.length, closes.length); i++) {
    const c = closes[i]
    if (typeof c === "number" && Number.isFinite(c)) {
      ts.push(timestamps[i]!)
      cl.push(c)
    }
  }
  if (!ts.length) return null
  return { timestamps: ts, close: cl }
}

async function fetchSymbol(symbol: string): Promise<SymbolResult> {
  try {
    const daily = await fetchYahoo(symbol, "2d", "1d", AbortSignal.timeout(12000))
    const { currentPrice, change, percentChange, lastUpdated } = extractDailyMetrics(daily)

    // Try intraday sparkline; tolerate failure
    let sparkline: SymbolResult["sparkline"] = null
    try {
      const intraday = await fetchYahoo(symbol, "1d", "1m", AbortSignal.timeout(12000))
      sparkline = extractIntradaySparkline(intraday)
    } catch {
      sparkline = null
    }

    return {
      symbol,
      currentPrice,
      change,
      percentChange,
      lastUpdated,
      sparkline,
      source: "yahoo-chart",
    }
  } catch (e) {
    return {
      symbol,
      currentPrice: null,
      change: null,
      percentChange: null,
      lastUpdated: null,
      sparkline: null,
      error: (e as Error).message,
      source: "yahoo-chart",
    }
  }
}

export async function GET() {
  try {
    const results = await Promise.all(SYMBOLS.map((s) => fetchSymbol(s)))
    const payload = results.reduce<Record<string, SymbolResult>>((acc, cur) => {
      acc[cur.symbol] = cur
      return acc
    }, {})

    // If every symbol failed, try to return last-good data instead of failing hard
    const allFailed = results.every((r) => r.error)
    if (allFailed) {
      if (LAST_GOOD) {
        return NextResponse.json(LAST_GOOD.payload, {
          status: 200,
          headers: {
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
            "X-Data-Stale": "1",
          },
        })
      }
      return NextResponse.json(
        { error: "Failed to fetch VIX dashboard data (all upstream requests failed)" },
        { status: 502 },
      )
    }

    // Store last-good where at least one symbol succeeded
    LAST_GOOD = { payload, ts: Date.now() }

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    })
  } catch (e) {
    // Catastrophic failure: return last-good if present
    if (LAST_GOOD) {
      return NextResponse.json(LAST_GOOD.payload, {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
          "X-Data-Stale": "1",
        },
      })
    }
    return NextResponse.json(
      { error: "Failed to fetch VIX dashboard data", details: (e as Error).message },
      { status: 502 },
    )
  }
}
