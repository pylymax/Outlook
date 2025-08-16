"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type Obs = { date: string; value: number }
type CciApi = { latest: { headline: Obs | null }; series: { headline: Obs[] }; meta?: any; warnings?: string[]; error?: string }

export default function CciLiveCard({ refreshKey = 0 }: { refreshKey?: number }) {
  const [state, setState] = useState<{ value?: number; prev?: number; lastDate?: string; error?: string; info?: string }>(
    {},
  )

  useEffect(() => {
    let aborted = false
    ;(async () => {
      try {
        const res = await fetch(`/api/cci?range=2Y`, { cache: "no-store" })
        const ct = res.headers.get("content-type") || ""
        const text = await res.text()
        if (!ct.includes("application/json")) throw new Error(`Non-JSON response (${res.status})`)
        const json = JSON.parse(text) as any
        if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`)
        const arr: Obs[] = json?.series?.headline || []
        const last = arr.at(-1)
        const prev = arr.at(-2)
        if (!aborted) {
          setState({
            value: last?.value,
            prev: prev?.value,
            lastDate: last?.date,
            info: json?.meta?.headlineSeriesUsed ? `Series: ${json.meta.headlineSeriesUsed}` : undefined,
          })
        }
      } catch (e: any) {
        if (!aborted) setState({ error: e?.message || "Failed to load CCI" })
      }
    })()
    return () => {
      aborted = true
    }
  }, [refreshKey])

  const { value, prev, lastDate, error, info } = state
  const delta = useMemo(() => (value != null && prev != null ? value - prev : undefined), [value, prev])
  const pct = useMemo(
    () => (value != null && prev != null && prev !== 0 ? ((value - prev) / prev) * 100 : undefined),
    [value, prev],
  )
  const regime = useMemo(() => {
    if (value == null) return undefined
    if (value >= 110) return "Elevated"
    if (value >= 90) return "Normal"
    return "Depressed"
  }, [value])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Current CCI</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {error ? (
          <div className="text-sm text-red-600">{error}</div>
        ) : (
          <>
            <div className="text-4xl font-semibold tabular-nums">{value != null ? value.toFixed(1) : "—"}</div>
            <div className="text-sm text-muted-foreground">{lastDate ? new Date(lastDate).toLocaleDateString() : "—"}</div>
            <div className="text-sm">
              <span
                className={cn(
                  "font-medium tabular-nums",
                  delta != null && delta >= 0 ? "text-emerald-600" : "text-red-600",
                )}
              >
                {delta != null ? `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}` : "—"}
              </span>
              <span className="text-muted-foreground"> ({pct != null ? `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%` : "—"})</span>
            </div>
            <div className="rounded-md bg-muted px-2 py-1 inline-block text-xs">
              Regime: <span className="font-medium">{regime || "—"}</span>
            </div>
            {info && <div className="text-xs text-muted-foreground">{info}</div>}
          </>
        )}
      </CardContent>
    </Card>
  )
}
