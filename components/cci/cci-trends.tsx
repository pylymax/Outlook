"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type Obs = { date: string; value: number }
type Api = { series: { headline: Obs[] }; meta?: any; warnings?: string[]; error?: string }

export default function CciTrends({ refreshKey = 0 }: { refreshKey?: number }) {
  const [rows, setRows] = useState<Obs[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [error, setError] = useState<string | undefined>()

  useEffect(() => {
    let aborted = false
    ;(async () => {
      try {
        const res = await fetch("/api/cci?range=10Y", { cache: "no-store" })
        const ct = res.headers.get("content-type") || ""
        const text = await res.text()
        if (!ct.includes("application/json")) throw new Error(`Non-JSON response (${res.status})`)
        const json = JSON.parse(text) as Api
        if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`)
        if (!aborted) {
          setRows(json?.series?.headline || [])
          setWarnings(json?.warnings || [])
        }
      } catch (e: any) {
        if (!aborted) setError(e?.message || "Failed to load trends")
      }
    })()
    return () => {
      aborted = true
    }
  }, [refreshKey])

  const latest10 = useMemo(() => rows.slice(-24).reverse(), [rows])

  return (
    <Card>
      <CardHeader>
        <CardTitle>CCI Trends</CardTitle>
      </CardHeader>
      <CardContent>
        {warnings.length > 0 && (
          <div className="mb-3 text-xs text-amber-600">{warnings.join(" • ")}</div>
        )}
        {error ? (
          <div className="text-sm text-red-600">{error}</div>
        ) : (
          <div className="max-h-[360px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-background">
                <tr className="text-left">
                  <th className="py-2 pr-2">Date</th>
                  <th className="py-2 pr-2">Value</th>
                  <th className="py-2 pr-2">% Change vs prior</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {latest10.map((d, i) => {
                  const prev = latest10[i + 1]
                  const pct = prev ? ((d.value - prev.value) / prev.value) * 100 : undefined
                  return (
                    <tr key={d.date}>
                      <td className="py-2 pr-2">{new Date(d.date).toLocaleDateString()}</td>
                      <td className="py-2 pr-2 tabular-nums">{d.value.toFixed(1)}</td>
                      <td className={`py-2 pr-2 tabular-nums ${pct != null && pct >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                        {pct != null ? `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%` : "—"}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
