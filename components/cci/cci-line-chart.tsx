"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Line, LineChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer, ReferenceLine } from "recharts"

type Obs = { date: string; value: number }
type CciApi = { series: { headline: Obs[] }; error?: string }

const EVENTS = [
  { date: "2008-09-15", label: "Lehman collapse" },
  { date: "2020-03-16", label: "COVID crash" },
  { date: "2022-06-01", label: "Inflation peak" },
]

export default function CciLineChart({ refreshKey = 0 }: { refreshKey?: number }) {
  const [range, setRange] = useState<"1Y" | "5Y" | "10Y">("5Y")
  const [rows, setRows] = useState<Obs[]>([])
  const [error, setError] = useState<string | undefined>()

  useEffect(() => {
    let aborted = false
    ;(async () => {
      try {
        const res = await fetch(`/api/cci?range=${range}`, { cache: "no-store" })
        const ct = res.headers.get("content-type") || ""
        const text = await res.text()
        if (!ct.includes("application/json")) throw new Error(`Non-JSON response (${res.status})`)
        const json = JSON.parse(text) as CciApi
        if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`)
        const data = json?.series?.headline || []
        if (!aborted) setRows(data)
      } catch (e: any) {
        if (!aborted) setError(e?.message || "Failed to load CCI series")
      }
    })()
    return () => {
      aborted = true
    }
  }, [range, refreshKey])

  const pctChange = useMemo(() => {
    if (rows.length < 2) return 0
    const first = rows[0].value
    const last = rows[rows.length - 1].value
    return first !== 0 ? ((last - first) / first) * 100 : 0
  }, [rows])

  return (
    <Card className="h-full">
      <CardHeader className="flex items-center justify-between">
        <CardTitle>CCI Historical Chart</CardTitle>
        <div className="hidden lg:flex gap-2">
          {(["1Y", "5Y", "10Y"] as const).map((k) => (
            <Button key={k} variant={k === range ? "default" : "ghost"} size="sm" onClick={() => setRange(k)}>
              {k}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="h-[420px]">
        <ChartContainer config={{ value: { label: "CCI", color: "hsl(var(--chart-1))" } }} className="h-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 10, right: 24, left: 8, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={(d) => d.slice(0, 7)} minTickGap={24} />
              <YAxis domain={["auto", "auto"]} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line type="monotone" dataKey="value" stroke="var(--color-value)" dot={false} strokeWidth={2} />
              {EVENTS.map((e) => (
                <ReferenceLine
                  key={e.date}
                  x={e.date}
                  label={{ value: e.label, position: "insideTop", angle: -90 }}
                  stroke="#999"
                  strokeDasharray="4 4"
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
        {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
        <div className="mt-2 text-sm text-muted-foreground">
          Range change: {pctChange >= 0 ? "+" : ""}
          {pctChange.toFixed(1)}%
        </div>
      </CardContent>
    </Card>
  )
}
