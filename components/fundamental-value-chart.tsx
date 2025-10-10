"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Legend,
  ReferenceLine,
} from "recharts"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

type WindowKey = "all" | "10Y" | "5Y" | "3Y" | "2Y" | "1Y"

interface ChartDataPoint {
  date: string
  timestamp: number
  price?: number | null
  earningsLine?: number | null
  fairValue?: number | null
}

const WINDOW_LABELS: { key: WindowKey; label: string }[] = [
  { key: "1Y", label: "1Y" },
  { key: "2Y", label: "2Y" },
  { key: "3Y", label: "3Y" },
  { key: "5Y", label: "5Y" },
  { key: "10Y", label: "10Y" },
  { key: "all", label: "Max" },
]

// Utils
const getTimeWindowYears = (window: WindowKey): number => {
  switch (window) {
    case "all":
      return 15
    case "10Y":
      return 10
    case "5Y":
      return 5
    case "3Y":
      return 3
    case "2Y":
      return 2
    case "1Y":
      return 1
    default:
      return 5
  }
}

const safeNumber = (v: any): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null)

const normalizeYahooChart = (payload: any): { date: string; close: number }[] => {
  // Try Yahoo Chart API shape
  const r = payload?.chart?.result?.[0]
  if (r?.timestamp && r?.indicators?.quote?.[0]?.close) {
    const ts: number[] = r.timestamp
    const closes: (number | null)[] = r.indicators.quote[0].close
    const list: { date: string; close: number }[] = []
    for (let i = 0; i < ts.length; i++) {
      const c = closes[i]
      if (typeof c === "number" && Number.isFinite(c)) {
        const d = new Date(ts[i] * 1000)
        list.push({ date: d.toISOString().slice(0, 10), close: c })
      }
    }
    return list
  }
  // Some adapters return { prices: [{ date, close }]}
  if (Array.isArray(payload?.prices)) {
    return payload.prices
      .map((p: any) => {
        const close = safeNumber(p.close)
        const date =
          typeof p.date === "string"
            ? p.date
            : Number.isFinite(p.date)
              ? new Date(p.date * 1000).toISOString().slice(0, 10)
              : null
        if (date && close != null) return { date, close }
        return null
      })
      .filter(Boolean) as { date: string; close: number }[]
  }
  // Generic fallback
  if (Array.isArray(payload)) {
    return (payload as any[])
      .map((p) => {
        const close = safeNumber(p.close)
        const date = typeof p.date === "string" ? p.date : null
        if (date && close != null) return { date, close }
        return null
      })
      .filter(Boolean) as { date: string; close: number }[]
  }
  return []
}

// Calculate a trimmed-mean "normal PE" from year-end price and annual EPS
function computeNormalPE(prices: { date: string; close: number }[], epsAnnual: { year: number; eps: number | null }[]) {
  const peList: number[] = []

  // Map prices by year; prefer December price; else last available in that year
  const byYear: Record<number, number> = {}
  for (const p of prices) {
    const d = new Date(p.date)
    const y = d.getFullYear()
    const m = d.getMonth()
    // prefer December (11); else keep updating with later months
    if (!(y in byYear) || m === 11 || m > new Date(byYear[y]).getMonth()) {
      byYear[y] = p.close
    }
  }

  for (const e of epsAnnual) {
    if (!e || e.eps == null || e.eps <= 0) continue
    const price = byYear[e.year]
    if (price && price > 0) {
      const pe = price / e.eps
      if (Number.isFinite(pe) && pe > 0 && pe < 100) peList.push(pe)
    }
  }
  if (!peList.length) return null
  peList.sort((a, b) => a - b)
  const trim = Math.floor(peList.length * 0.2)
  const arr = peList.slice(trim, -trim || undefined)
  const avg = arr.reduce((s, v) => s + v, 0) / arr.length
  return Number.isFinite(avg) ? avg : null
}

export function FundamentalValueChart() {
  const [chartData, setChartData] = useState<ChartDataPoint[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ticker, setTicker] = useState("AAPL")
  const [timeWindow, setTimeWindow] = useState<WindowKey>("5Y")
  const [currentPrice, setCurrentPrice] = useState<number | null>(null)

  // Initialize ticker from persisted settings if available
  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("fv.symbol") : null
    if (saved) setTicker(saved)
  }, [])

  const loadData = async (symbol: string) => {
    setLoading(true)
    setError(null)
    setChartData([])

    try {
      const years = getTimeWindowYears(timeWindow)
      const rangeParam =
        years >= 10 ? "10y" : years === 5 ? "5y" : years === 3 ? "3y" : years === 2 ? "2y" : years === 1 ? "1y" : "max"

      const priceRes = await fetch(
        `/api/yahoo-finance?symbol=${encodeURIComponent(symbol)}&endpoint=history&range=${encodeURIComponent(rangeParam)}`,
        { cache: "no-store" },
      )

      if (!priceRes.ok) {
        const errorText = await priceRes.text()
        try {
          const errorJson = JSON.parse(errorText)
          throw new Error(errorJson.error || `HTTP ${priceRes.status}`)
        } catch {
          throw new Error(`Failed to fetch price data: ${errorText}`)
        }
      }

      const priceJson = await priceRes.json()
      const priceSeries = normalizeYahooChart(priceJson)
      if (!priceSeries.length) throw new Error("No price history available.")

      const lastClose = priceSeries[priceSeries.length - 1]?.close ?? null
      setCurrentPrice(lastClose ?? null)

      const epsRes = await fetch(`/api/alpha-vantage?function=EARNINGS&symbol=${encodeURIComponent(symbol)}`, {
        cache: "no-store",
      })

      if (!epsRes.ok) {
        const errorText = await epsRes.text()
        try {
          const errorJson = JSON.parse(errorText)
          throw new Error(errorJson.error || `Failed to load EPS: HTTP ${epsRes.status}`)
        } catch {
          throw new Error(`Failed to load EPS data: ${errorText}`)
        }
      }

      const epsJson = await epsRes.json()
      const epsAnnual: { year: number; eps: number | null }[] = []

      if (epsJson.annualEarnings && Array.isArray(epsJson.annualEarnings)) {
        epsJson.annualEarnings.forEach((earning: any) => {
          const year = Number.parseInt(earning.fiscalDateEnding?.substring(0, 4))
          const eps = Number.parseFloat(earning.reportedEPS)
          if (year && !isNaN(eps)) {
            epsAnnual.push({ year, eps })
          }
        })
      }

      // Compute "normal PE" based on historical price and EPS
      const normalPE = computeNormalPE(priceSeries, epsAnnual)

      // Build earningsLine and fairValue series (earnings-based fair value)
      const epsByYear = new Map<number, number>()
      for (const e of epsAnnual) if (e.eps != null) epsByYear.set(e.year, e.eps)

      // Sample to reduce points for long ranges
      const yearsBack = getTimeWindowYears(timeWindow)
      const cutoff = new Date()
      cutoff.setFullYear(cutoff.getFullYear() - yearsBack)
      const filtered = priceSeries.filter((p) => new Date(p.date) >= cutoff)

      const sampleInterval = timeWindow === "1Y" ? 3 : timeWindow === "2Y" ? 7 : timeWindow === "3Y" ? 10 : 14
      const sampled = filtered.filter((_, idx) => idx % sampleInterval === 0)

      const data: ChartDataPoint[] = sampled.map((p) => {
        const year = new Date(p.date).getFullYear()
        const eps = epsByYear.get(year)
        const earningsLine = normalPE != null && eps != null && eps > 0 ? normalPE * eps : null
        const fairValue = earningsLine // AV-driven earnings-based fair value (no rate adjustment)
        return {
          date: p.date,
          timestamp: new Date(p.date).getTime(),
          price: p.close,
          earningsLine,
          fairValue,
        }
      })

      setChartData(data)
    } catch (err) {
      console.error("Chart data loading error:", err)
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData(ticker)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticker, timeWindow])

  const chartConfig = useMemo(
    () => ({
      price: { label: "Price", color: "hsl(var(--chart-1))" },
      earningsLine: { label: "Earnings × Normal P/E", color: "hsl(var(--chart-2))" },
      fairValue: { label: "Fair Value (earnings-based)", color: "hsl(var(--chart-3))" },
    }),
    [],
  )

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Fundamental Value</CardTitle>
        <CardDescription>Price vs. earnings-based fair value (Alpha Vantage EPS + Yahoo price).</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Controls */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <label htmlFor="ticker" className="sr-only">
              Ticker
            </label>
            <Input
              id="ticker"
              type="text"
              value={ticker}
              onChange={(e) => setTicker(e.target.value.toUpperCase())}
              placeholder="Enter ticker symbol"
              className="w-36"
            />
            <Button onClick={() => loadData(ticker)}>Load</Button>
          </div>
          <div className="flex items-center gap-1">
            {WINDOW_LABELS.map((w) => (
              <Button
                key={w.key}
                size="sm"
                variant={timeWindow === w.key ? "default" : "ghost"}
                onClick={() => setTimeWindow(w.key)}
              >
                {w.label}
              </Button>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <span className="inline-block size-2 rounded-full" style={{ background: "hsl(var(--chart-1))" }} />
              Price
            </div>
            <div className="flex items-center gap-1">
              <span className="inline-block size-2 rounded-full" style={{ background: "hsl(var(--chart-2))" }} />
              Earnings × Normal P/E
            </div>
            <div className="flex items-center gap-1">
              <span className="inline-block size-2 rounded-full" style={{ background: "hsl(var(--chart-3))" }} />
              Fair Value (earnings-based)
            </div>
          </div>
        </div>

        {/* Chart */}
        {loading && (
          <div className="flex items-center justify-center h-[420px] text-muted-foreground">Loading chart data...</div>
        )}
        {error && <div className="flex items-center justify-center h-[420px] text-destructive">Error: {error}</div>}

        {!loading && !error && chartData.length > 0 && (
          <ChartContainer
            config={{
              price: { label: "Price", color: "hsl(var(--chart-1))" },
              earningsLine: { label: "Earnings × Normal P/E", color: "hsl(var(--chart-2))" },
              fairValue: { label: "Fair Value (earnings-based)", color: "hsl(var(--chart-3))" },
            }}
            className="h-[420px] w-full"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} minTickGap={24} />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 12 }}
                  width={60}
                  tickFormatter={(v) => (v >= 1 ? `$${Math.round(v)}` : `$${v.toFixed(2)}`)}
                />
                <Tooltip content={<ChartTooltipContent />} />
                <Legend />

                {/* Price */}
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="price"
                  name={chartConfig.price.label}
                  stroke="var(--color-price)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />

                {/* Earnings x Normal P/E */}
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="earningsLine"
                  name={chartConfig.earningsLine.label}
                  stroke="var(--color-earningsLine)"
                  strokeWidth={2}
                  dot={false}
                  strokeDasharray="4 2"
                  isAnimationActive={false}
                />

                {/* Fair value (earnings-based) */}
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="fairValue"
                  name={chartConfig.fairValue.label}
                  stroke="var(--color-fairValue)"
                  strokeWidth={2}
                  dot={false}
                  strokeDasharray="2 2"
                  isAnimationActive={false}
                />

                {currentPrice != null && (
                  <ReferenceLine
                    y={currentPrice}
                    yAxisId="left"
                    stroke="hsl(var(--muted-foreground))"
                    strokeDasharray="3 3"
                    ifOverflow="discard"
                  />
                )}

                <ChartTooltip cursor={{ stroke: "hsl(var(--muted))", strokeWidth: 1 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        )}

        {!loading && !error && chartData.length === 0 && (
          <div className="flex items-center justify-center h-[420px] text-muted-foreground">
            No data available for {ticker}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
