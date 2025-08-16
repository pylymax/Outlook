import { NextResponse } from "next/server"

const cache = new Map<string, { data: any; ts: number; ttlMs: number }>()
function getCached(key: string) {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.ts < hit.ttlMs) return hit.data
  if (hit) cache.delete(key)
  return null
}
function setCached(key: string, data: any, ttlSeconds: number) {
  cache.set(key, { data, ts: Date.now(), ttlMs: ttlSeconds * 1000 })
}
function safeNumber(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null
}
async function safeJsonFetch(url: string) {
  const res = await fetch(url, { cache: "no-store" })
  const text = await res.text()
  if (!res.ok) {
    try {
      const j = JSON.parse(text)
      throw new Error(j.error || text)
    } catch {
      throw new Error(text || `Request failed: ${res.status}`)
    }
  }
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`Invalid JSON from ${url}: ${text.slice(0, 180)}...`)
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const symbol = (searchParams.get("symbol") || "").toUpperCase().trim()
  if (!symbol) {
    return NextResponse.json({ error: "Valid symbol is required" }, { status: 400 })
  }

  const cacheKey = `fundamentals:yf:${symbol}`
  const cached = getCached(cacheKey)
  if (cached) return NextResponse.json(cached)

  try {
    // Use your existing yfinance bridge to get .info
    const base = process.env.NEXT_PUBLIC_BASE_URL || ""
    const info = await safeJsonFetch(
      `${base}/api/yahoo-finance?symbol=${encodeURIComponent(symbol)}&endpoint=info`,
    ).catch(() => ({}))

    // Pull what yfinance provides; otherwise derive where reasonable.
    const currentPrice =
      safeNumber(info?.currentPrice) ?? safeNumber(info?.regularMarketPrice) ?? safeNumber(info?.previousClose)
    const pe = safeNumber(info?.trailingPE) ?? safeNumber(info?.peRatio)
    const pb = safeNumber(info?.priceToBook)
    const ps = safeNumber(info?.priceToSalesTrailing12Months) ?? safeNumber((info as any)?.priceToSales) ?? null // depends on yfinance fields
    const dividendYieldPct = safeNumber(info?.dividendYield)
    const eps =
      safeNumber(info?.trailingEps) ??
      safeNumber((info as any)?.regularMarketEPS) ??
      (pe && currentPrice ? currentPrice / pe : null)
    const peg =
      safeNumber(info?.pegRatio) ??
      safeNumber((info as any)?.trailingPegRatio) ??
      (pe != null && safeNumber(info?.revenueGrowth) && (info.revenueGrowth as number) > 0
        ? pe / ((info.revenueGrowth as number) * 100)
        : null)
    const roePct = safeNumber((info as any)?.returnOnEquity)
    const roaPct = safeNumber((info as any)?.returnOnAssets)
    const de = safeNumber((info as any)?.debtToEquity)
    const currentRatio = safeNumber((info as any)?.currentRatio) ?? null // usually not present in yfinance
    const fcf = null // yfinance .info does not directly provide FCF; skip as requested
    const operatingMarginPct = safeNumber((info as any)?.operatingMargins)
    const revenueGrowthPct = safeNumber((info as any)?.revenueGrowth)
    const marketCap = safeNumber(info?.marketCap)

    const payload = {
      symbol,
      updatedAt: new Date().toISOString(),
      metrics: {
        currentPrice,
        pe,
        pb,
        ps,
        dividendYieldPct,
        eps,
        peg,
        roePct,
        roaPct,
        de,
        currentRatio,
        fcf,
        operatingMarginPct,
        revenueGrowthPct,
        marketCap,
      },
      sources: {
        currentPrice: currentPrice != null ? "yfinance" : null,
        pe: pe != null ? "yfinance" : null,
        pb: pb != null ? "yfinance" : null,
        ps: ps != null ? "yfinance" : null,
        dividendYieldPct: dividendYieldPct != null ? "yfinance" : null,
        eps: eps != null ? (safeNumber(info?.trailingEps) != null ? "yfinance" : "derived") : null,
        peg:
          peg != null
            ? safeNumber(info?.pegRatio) != null || safeNumber((info as any)?.trailingPegRatio) != null
              ? "yfinance"
              : "derived"
            : null,
        roePct: roePct != null ? "yfinance" : null,
        roaPct: roaPct != null ? "yfinance" : null,
        de: de != null ? "yfinance" : null,
        currentRatio: currentRatio != null ? "yfinance" : null,
        fcf: null,
        operatingMarginPct: operatingMarginPct != null ? "yfinance" : null,
        revenueGrowthPct: revenueGrowthPct != null ? "yfinance" : null,
        marketCap: marketCap != null ? "yfinance" : null,
      },
    }

    // brief cache
    setCached(cacheKey, payload, 60)
    return NextResponse.json(payload)
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
