"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { RefreshCcw } from 'lucide-react'
import { cn } from "@/lib/utils"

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
}

async function safeJson(res: Response) {
  const ct = res.headers.get("content-type") || ""
  if (!ct.includes("application/json")) {
    const text = await res.text()
    throw new Error(`Non-JSON response: status=${res.status} ct=${ct} body=${text.slice(0, 160)}`)
  }
  return res.json()
}

export default function LiveVixDisplay() {
  const [data, setData] = useState<SymbolResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/yahoo-finance-vix", { cache: "no-store" })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`)
      }
      const json = (await safeJson(res)) as Record<string, SymbolResult>
      const vix = json["^VIX"]
      if (!vix) throw new Error("Missing ^VIX in response")
      setData(vix)
      setLastUpdated(new Date().toLocaleTimeString())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const id = setInterval(fetchData, 60000)
    return () => clearInterval(id)
  }, [fetchData])

  const changeColor = useMemo(() => {
    const chg = data?.change
    if (chg == null) return "text-muted-foreground"
    if (chg > 0) return "text-red-500"
    if (chg < 0) return "text-green-600"
    return "text-muted-foreground"
  }, [data?.change])

  return (
    <Card className="w-full">
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-sm font-medium">Live VIX Index</CardTitle>
        <Button variant="ghost" size="icon" onClick={fetchData} disabled={loading} aria-label="Refresh VIX">
          <RefreshCcw className={cn("h-4 w-4", loading && "animate-spin")} />
        </Button>
      </CardHeader>
      <CardContent>
        {loading && !data ? (
          <div className="text-sm text-muted-foreground">Loading...</div>
        ) : error ? (
          <div className="text-sm text-red-600">Failed to load: {error}</div>
        ) : (
          <>
            <div className="flex items-baseline gap-3">
              <div className="text-5xl font-bold tabular-nums">{data?.currentPrice?.toFixed(2) ?? "N/A"}</div>
              <div className={cn("text-xl tabular-nums", changeColor)}>
                {data?.change != null ? `${data.change > 0 ? "+" : ""}${data.change.toFixed(2)}` : "N/A"}
              </div>
              <div className={cn("text-lg tabular-nums", changeColor)}>
                {data?.percentChange != null ? `(${data.percentChange.toFixed(2)}%)` : ""}
              </div>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">Last updated: {lastUpdated || "—"}</div>
            <div className="mt-3 h-16 w-full">
              {/* Minimal sparkline without external libs */}
              {data?.sparkline?.timestamps && data.sparkline.close && data.sparkline.timestamps.length > 1 ? (
                <Sparkline values={data.sparkline.close} />
              ) : (
                <div className="text-xs text-muted-foreground">No intraday sparkline</div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function Sparkline({ values }: { values: number[] }) {
  // Simple SVG sparkline
  const w = 400
  const h = 64
  const pad = 6
  const min = Math.min(...values)
  const max = Math.max(...values)
  const norm = (v: number) => (max === min ? 0.5 : (v - min) / (max - min))
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - 2 * pad)
    const y = pad + (1 - norm(v)) * (h - 2 * pad)
    return `${x},${y}`
  })
  const color = values[values.length - 1] >= values[0] ? "#dc2626" : "#16a34a" // red up, green down
  return (
    <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="2" points={pts.join(" ")} />
    </svg>
  )
}
