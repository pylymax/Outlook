import type { YahooPoint } from "@/types/sentiment"

type YahooChartResponse = {
  chart?: {
    result?: Array<{
      meta?: { currency?: string; regularMarketPrice?: number }
      timestamp?: number[]
      indicators?: { quote?: Array<{ close?: Array<number | null> }> }
    }>
    error?: { code?: string; description?: string }
  }
}

type YahooQuoteResponse = {
  quoteResponse?: {
    result?: Array<{
      symbol: string
      currency?: string
      regularMarketPrice?: number
      postMarketPrice?: number
      preMarketPrice?: number
    }>
  }
}

/**
 * Fetch Yahoo Finance chart data on the server to avoid CORS.
 */
export async function fetchYahooChart(symbol: string, range: string, interval: string) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol,
  )}?range=${encodeURIComponent(range)}&interval=${encodeURIComponent(interval)}&includePrePost=false&events=div%2Csplit`
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`Yahoo chart ${symbol} ${res.status}: ${txt}`)
  }
  const json = (await res.json()) as YahooChartResponse
  const r = json.chart?.result?.[0]
  const timestamps = r?.timestamp ?? []
  const closes = r?.indicators?.quote?.[0]?.close ?? []
  const points: YahooPoint[] = timestamps.map((t, i) => ({ time: t * 1000, close: closes[i] ?? null }))
  const last = r?.meta?.regularMarketPrice ?? null
  const currency = r?.meta?.currency
  return { points, last, currency }
}

/**
 * Fetch Yahoo Finance quotes for a list of symbols.
 */
export async function fetchYahooQuotes(symbols: string[]) {
  if (!symbols.length) return []
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(symbols.join(","))}`
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    const txt = await res.text()
    throw new Error(`Yahoo quote ${res.status}: ${txt}`)
  }
  const json = (await res.json()) as YahooQuoteResponse
  const results = (json.quoteResponse?.result ?? []).map((q) => ({
    symbol: q.symbol,
    currency: q.currency ?? "USD",
    price: (q.regularMarketPrice ?? q.postMarketPrice ?? q.preMarketPrice ?? null) as number | null,
  }))
  return results
}
