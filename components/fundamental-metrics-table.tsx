"use client"

import { useEffect, useMemo, useState, useCallback } from "react"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip"
import { Switch } from "@/components/ui/switch"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Info, Download } from "lucide-react"
import { cn } from "@/lib/utils"

type FundamentalsResponse = {
  symbol: string
  updatedAt: string
  metrics: {
    currentPrice: number | null
    pe: number | null
    pb: number | null
    ps: number | null
    dividendYieldPct: number | null
    eps: number | null
    peg: number | null
    roePct: number | null
    roaPct: number | null
    de: number | null
    currentRatio: number | null
    fcf: number | null
    operatingMarginPct: number | null
    revenueGrowthPct: number | null
    marketCap: number | null
  }
  sources: Record<string, string | null>
}

function formatCurrency(v: number | null | undefined) {
  if (v == null) return "N/A"
  if (Math.abs(v) >= 1) return `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
  return `$${v.toFixed(2)}`
}
function formatRatio(v: number | null | undefined, d = 2) {
  return v == null || !Number.isFinite(v) ? "N/A" : v.toFixed(d)
}
function formatPercent(v: number | null | undefined, d = 1) {
  return v == null || !Number.isFinite(v) ? "N/A" : `${(v * 100).toFixed(d)}%`
}

// traffic helpers
function trafficClass(pe: number | null) {
  if (pe == null || pe <= 0) return "text-muted-foreground"
  if (pe < 14) return "text-emerald-500"
  if (pe <= 25) return "text-amber-500"
  return "text-rose-500"
}
function trafficPB(pb: number | null) {
  if (pb == null || pb <= 0) return "text-muted-foreground"
  if (pb < 2) return "text-emerald-500"
  if (pb <= 3.5) return "text-amber-500"
  return "text-rose-500"
}
function trafficPS(ps: number | null) {
  if (ps == null || ps <= 0) return "text-muted-foreground"
  if (ps < 2) return "text-emerald-500"
  if (ps <= 3.5) return "text-amber-500"
  return "text-rose-500"
}
function trafficDividend(y: number | null) {
  if (y == null || y < 0) return "text-muted-foreground"
  if (y >= 0.03 && y <= 0.05) return "text-emerald-500"
  if (y >= 0.02 && y <= 0.07) return "text-amber-500"
  return "text-rose-500"
}
function trafficPEG(v: number | null) {
  if (v == null || v <= 0) return "text-muted-foreground"
  if (v < 1) return "text-emerald-500"
  if (v <= 1.5) return "text-amber-500"
  return "text-rose-500"
}
function trafficROE(v: number | null) {
  if (v == null) return "text-muted-foreground"
  if (v > 0.2) return "text-emerald-500"
  if (v >= 0.1) return "text-amber-500"
  return "text-rose-500"
}
function trafficROA(v: number | null) {
  if (v == null) return "text-muted-foreground"
  if (v > 0.08) return "text-emerald-500"
  if (v >= 0.04) return "text-amber-500"
  return "text-rose-500"
}
function trafficDE(v: number | null) {
  if (v == null || v < 0) return "text-muted-foreground"
  if (v <= 0.8) return "text-emerald-500"
  if (v <= 2) return "text-amber-500"
  return "text-rose-500"
}
function trafficCurrentRatio(v: number | null) {
  if (v == null || v < 0) return "text-muted-foreground"
  if (v >= 1.5 && v <= 3) return "text-emerald-500"
  if ((v >= 1.25 && v < 1.5) || (v > 3 && v <= 3.5)) return "text-amber-500"
  return "text-rose-500"
}
function trafficOperatingMargin(v: number | null) {
  if (v == null) return "text-muted-foreground"
  if (v > 0.15) return "text-emerald-500"
  if (v >= 0.05) return "text-amber-500"
  return "text-rose-500"
}
function trafficRevenueGrowth(v: number | null) {
  if (v == null) return "text-muted-foreground"
  if (v > 0.15) return "text-emerald-500"
  if (v >= 0) return "text-amber-500"
  return "text-rose-500"
}

const metricHelp: Record<string, string> = {
  currentPrice: "Latest market price.",
  pe: "Price divided by trailing 12-month earnings per share.",
  pb: "Price divided by book value per share.",
  ps: "Price divided by trailing 12-month sales per share.",
  dividendYieldPct: "Annual dividends per share divided by price.",
  eps: "Earnings per share (trailing or derived).",
  peg: "P/E divided by earnings growth (lower is better).",
  roePct: "Net income divided by shareholder equity.",
  roaPct: "Net income divided by total assets.",
  de: "Total debt divided by shareholder equity.",
  currentRatio: "Current assets divided by current liabilities.",
  fcf: "Operating cash flow minus capital expenditures.",
  operatingMarginPct: "Operating income divided by revenue.",
  revenueGrowthPct: "Year-over-year revenue growth.",
  marketCap: "Market capitalization (price × shares).",
}

export default function FundamentalMetricsTable({ initialSymbol = "AAPL" }: { initialSymbol?: string }) {
  const [symbolInput, setSymbolInput] = useState(initialSymbol)
  const [symbol, setSymbol] = useState(initialSymbol)
  const [live, setLive] = useState(true)
  const [interval, setIntervalMs] = useState(30000)
  const [data, setData] = useState<FundamentalsResponse | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [isValidating, setIsValidating] = useState(false)

  // Load persisted settings
  useEffect(() => {
    const savedSymbol = localStorage.getItem("fv.symbol")
    const savedLive = localStorage.getItem("fv.live")
    const savedInterval = localStorage.getItem("fv.interval")
    if (savedSymbol) {
      setSymbolInput(savedSymbol)
      setSymbol(savedSymbol)
    }
    if (savedLive != null) {
      setLive(savedLive === "true")
    }
    if (savedInterval && !Number.isNaN(Number(savedInterval))) {
      setIntervalMs(Number(savedInterval))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persist on change
  useEffect(() => {
    localStorage.setItem("fv.symbol", symbol)
  }, [symbol])
  useEffect(() => {
    localStorage.setItem("fv.live", String(live))
  }, [live])
  useEffect(() => {
    localStorage.setItem("fv.interval", String(interval))
  }, [interval])

  const fetchData = useCallback(async (sym: string) => {
    if (!sym) return

    setIsValidating(true)
    setError(null)

    try {
      const res = await fetch(`/api/yahoo-finance?symbol=${encodeURIComponent(sym)}&endpoint=info`, {
        cache: "no-store",
      })
      const text = await res.text()

      if (!res.ok) {
        try {
          const j = JSON.parse(text)
          throw new Error(j.error || text)
        } catch {
          throw new Error(text)
        }
      }

      const yahooData = JSON.parse(text)

      const transformedData: FundamentalsResponse = {
        symbol: sym,
        updatedAt: new Date().toISOString(),
        metrics: {
          currentPrice: yahooData.regularMarketPrice || yahooData.currentPrice || null,
          pe: yahooData.trailingPE || yahooData.forwardPE || null,
          pb: yahooData.priceToBook || null,
          ps: yahooData.priceToSalesTrailing12Months || null,
          dividendYieldPct: yahooData.dividendYield || null,
          eps: yahooData.trailingEps || yahooData.forwardEps || null,
          peg: yahooData.pegRatio || null,
          roePct: yahooData.returnOnEquity || null,
          roaPct: yahooData.returnOnAssets || null,
          de: yahooData.debtToEquity || null,
          currentRatio: yahooData.currentRatio || null,
          fcf: yahooData.freeCashflow || null,
          operatingMarginPct: yahooData.operatingMargins || null,
          revenueGrowthPct: yahooData.revenueGrowth || null,
          marketCap: yahooData.marketCap || null,
        },
        sources: {
          currentPrice: "Yahoo Finance",
          pe: "Yahoo Finance",
          pb: "Yahoo Finance",
          ps: "Yahoo Finance",
          dividendYieldPct: "Yahoo Finance",
          eps: "Yahoo Finance",
          peg: "Yahoo Finance",
          roePct: "Yahoo Finance",
          roaPct: "Yahoo Finance",
          de: "Yahoo Finance",
          currentRatio: "Yahoo Finance",
          fcf: "Yahoo Finance",
          operatingMarginPct: "Yahoo Finance",
          revenueGrowthPct: "Yahoo Finance",
          marketCap: "Yahoo Finance",
        },
      }

      setData(transformedData)
    } catch (err) {
      console.error("Fundamentals fetch error:", err)
      setError(err as Error)
    } finally {
      setIsValidating(false)
    }
  }, [])

  useEffect(() => {
    if (symbol) {
      fetchData(symbol)
    }
  }, [symbol, fetchData])

  useEffect(() => {
    if (!live || !symbol) return

    const intervalId = setInterval(() => {
      fetchData(symbol)
    }, interval)

    return () => clearInterval(intervalId)
  }, [live, symbol, interval, fetchData])

  const mutate = useCallback(() => {
    if (symbol) {
      fetchData(symbol)
    }
  }, [symbol, fetchData])

  const rows = useMemo(() => {
    const m = data?.metrics
    if (!m) return []
    return [
      { key: "currentPrice", label: "Current Price", value: formatCurrency(m.currentPrice), className: "" },
      { key: "pe", label: "P/E Ratio", value: formatRatio(m.pe, 2), className: trafficClass(m.pe) },
      { key: "pb", label: "P/B Ratio", value: formatRatio(m.pb, 2), className: trafficPB(m.pb) },
      { key: "ps", label: "P/S Ratio", value: formatRatio(m.ps, 2), className: trafficPS(m.ps) },
      {
        key: "dividendYieldPct",
        label: "Dividend Yield",
        value: formatPercent(m.dividendYieldPct, 1),
        className: trafficDividend(m.dividendYieldPct),
      },
      { key: "eps", label: "EPS", value: formatCurrency(m.eps), className: "" },
      {
        key: "peg",
        label: "PEG",
        value: m.peg != null && Number.isFinite(m.peg) ? m.peg.toFixed(2) : "N/A",
        className: trafficPEG(m.peg),
      },
      { key: "roePct", label: "ROE", value: formatPercent(m.roePct, 1), className: trafficROE(m.roePct) },
      { key: "roaPct", label: "ROA", value: formatPercent(m.roaPct, 1), className: trafficROA(m.roaPct) },
      { key: "de", label: "D/E", value: formatRatio(m.de, 2), className: trafficDE(m.de) },
      {
        key: "currentRatio",
        label: "Current Ratio",
        value: formatRatio(m.currentRatio, 2),
        className: trafficCurrentRatio(m.currentRatio),
      },
      { key: "fcf", label: "Free Cash Flow", value: formatCurrency(m.fcf), className: "" },
      {
        key: "operatingMarginPct",
        label: "Operating Margin",
        value: formatPercent(m.operatingMarginPct, 1),
        className: trafficOperatingMargin(m.operatingMarginPct),
      },
      {
        key: "revenueGrowthPct",
        label: "Revenue Growth",
        value: formatPercent(m.revenueGrowthPct, 1),
        className: trafficRevenueGrowth(m.revenueGrowthPct),
      },
      {
        key: "marketCap",
        label: "Market Cap",
        value: m.marketCap != null ? `$${(m.marketCap / 1_000_000_000).toFixed(2)}B` : "N/A",
        className: "",
      },
    ]
  }, [data])

  function downloadCSV() {
    if (!data) return
    const header = ["Metric", "Value", "Source"]
    const lines = rows.map((r) => [r.label, r.value, data.sources[r.key] || "-"])
    lines.push(["Symbol", data.symbol, "-"])
    lines.push(["Updated At", data.updatedAt, "-"])
    const csv = [header, ...lines]
      .map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${data.symbol}-fundamentals.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Card className="w-full">
      <CardHeader className="gap-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Fundamental Metrics</CardTitle>
            <CardDescription>
              Real-time fundamentals from yfinance (no FMP). Hover info for definitions.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={downloadCSV}>
            <Download className="mr-2 h-4 w-4" /> Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <label htmlFor="symbol" className="sr-only">
              Ticker
            </label>
            <Input
              id="symbol"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value.toUpperCase())}
              className="w-36"
              placeholder="AAPL"
            />
            <Button
              onClick={() => {
                const s = symbolInput.trim()
                if (s) {
                  setSymbol(s)
                  localStorage.setItem("fv.symbol", s)
                  mutate()
                }
              }}
              disabled={!symbolInput.trim()}
            >
              Load
            </Button>
            <div className="text-xs text-muted-foreground">
              {data?.symbol ? `Last update: ${new Date(data.updatedAt).toLocaleTimeString()}` : ""}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Switch id="live" checked={live} onCheckedChange={setLive} />
              <label htmlFor="live" className="text-sm">
                Live updates
              </label>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Every</span>
              <Select value={String(interval)} onValueChange={(v) => setIntervalMs(Number(v))}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Interval" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10000">10s</SelectItem>
                  <SelectItem value="30000">30s</SelectItem>
                  <SelectItem value="60000">1m</SelectItem>
                  <SelectItem value="180000">3m</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {error && <div className="text-sm text-rose-500">{error.message}</div>}

        {!error && !data && <div className="text-sm text-muted-foreground">Loading fundamentals...</div>}

        {data && (
          <TooltipProvider delayDuration={0}>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[220px]">Metric</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead className="hidden md:table-cell">Source</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.key}>
                      <TableCell className="flex items-center gap-2">
                        <span>{r.label}</span>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent side="top">
                            <div className="max-w-xs text-sm">
                              {metricHelp[r.key] || "Metric description unavailable."}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell className={cn("font-medium", r.className)}>{r.value}</TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                        {data.sources[r.key] || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell className="font-semibold">Symbol</TableCell>
                    <TableCell className="text-muted-foreground">{data.symbol}</TableCell>
                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground">-</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </TooltipProvider>
        )}

        {isValidating && !error && <div className="text-xs text-muted-foreground">Refreshing…</div>}
      </CardContent>
    </Card>
  )
}
