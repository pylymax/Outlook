"use client"

import { useCallback, useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { RefreshCcw } from 'lucide-react'
import { cn } from "@/lib/utils"

type SymbolResult = {
  symbol: string
  currentPrice: number | null
  change: number | null
  percentChange: number | null
  lastUpdated: number | null
  error?: string
}

const ORDER = ["^VIX", "^VIX9D", "^VIX3M", "^VXMT", "^VVIX", "^SKEW"]
const LABELS: Record<string, string> = {
  "^VIX": "VIX",
  "^VIX9D": "VIX9D",
  "^VIX3M": "VIX3M",
  "^VXMT": "VXMT",
  "^VVIX": "VVIX",
  "^SKEW": "SKEW",
}

async function safeJson(res: Response) {
  const ct = res.headers.get("content-type") || ""
  if (!ct.includes("application/json")) {
    const text = await res.text()
    throw new Error(`Non-JSON response: status=${res.status} ct=${ct} body=${text.slice(0, 160)}`)
  }
  return res.json()
}

export default function VolatilityDashboard() {
  const [rows, setRows] = useState<Record<string, SymbolResult>>({})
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
      setRows(json)
      setLastUpdated(new Date().toLocaleTimeString())
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const id = setInterval(fetchData, 300000) // 5m
    return () => clearInterval(id)
  }, [fetchData])

  return (
    <Card className="w-full">
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="text-sm font-medium">Volatility Dashboard</CardTitle>
        <Button variant="ghost" size="icon" onClick={fetchData} disabled={loading} aria-label="Refresh Volatility">
          <RefreshCcw className={cn("h-4 w-4", loading && "animate-spin")} />
        </Button>
      </CardHeader>
      <CardContent>
        {loading && Object.keys(rows).length === 0 ? (
          <div className="text-sm text-muted-foreground">Loading...</div>
        ) : error ? (
          <div className="text-sm text-red-600">Failed to load: {error}</div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Index</TableHead>
                  <TableHead className="text-right">Current</TableHead>
                  <TableHead className="text-right">Change</TableHead>
                  <TableHead className="text-right">% Change</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ORDER.map((sym) => {
                  const r = rows[sym]
                  const changeColor =
                    r?.change == null
                      ? "text-muted-foreground"
                      : r.change > 0
                      ? "text-red-500"
                      : r.change < 0
                      ? "text-green-600"
                      : "text-muted-foreground"
                  return (
                    <TableRow key={sym}>
                      <TableCell className="font-medium">{LABELS[sym]}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {r?.currentPrice != null ? r.currentPrice.toFixed(2) : "N/A"}
                      </TableCell>
                      <TableCell className={cn("text-right tabular-nums", changeColor)}>
                        {r?.change != null ? `${r.change > 0 ? "+" : ""}${r.change.toFixed(2)}` : "N/A"}
                      </TableCell>
                      <TableCell className={cn("text-right tabular-nums", changeColor)}>
                        {r?.percentChange != null ? `${r.percentChange.toFixed(2)}%` : "N/A"}
                      </TableCell>
                      <TableCell className="text-right">
                        {r?.error ? <span className="text-xs text-amber-600">partial error</span> : <span className="text-xs text-muted-foreground">ok</span>}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <div className="mt-2 text-xs text-muted-foreground">Last updated: {lastUpdated || "—"}</div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
