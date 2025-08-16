"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Line, LineChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from "recharts"

type Obs = { date: string; value: number }

export default function CciForecast({ refreshKey = 0 }: { refreshKey?: number }) {
  const [hist, setHist] = useState<Obs[]>([])
  const [inflDelta, setInflDelta] = useState(-0.5) // user assumption: next 12m CPI YoY change (%-pts)
  const [unempDelta, setUnempDelta] = useState(0.2) // user assumption: next 12m unemployment change (%-pts)
  const [error, setError] = useState<string | undefined>()

  useEffect(() => {
    let aborted = false
    ;(async () => {
      try {
        const res = await fetch(`/api/cci?range=5Y`, { cache: "no-store" })
        const ct = res.headers.get("content-type") || ""
        const text = await res.text()
        if (!ct.includes("application/json")) throw new Error(`Non-JSON response (${res.status})`)
        const json = JSON.parse(text) as any
        if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`)
        const data: Obs[] = json?.series?.headline || []
        if (!aborted) setHist(data.slice(-120)) // ~10y monthly cap
      } catch (e: any) {
        if (!aborted) setError(e?.message || "Failed to load history")
      }
    })()
    return () => {
      aborted = true
    }
  }, [refreshKey])

  const forecast = useMemo(() => {
    if (!hist.length) return []
    const last = hist[hist.length - 1]
    const items: { date: string; value: number; type: "hist" | "forecast" }[] = hist.map((d) => ({
      date: d.date,
      value: d.value,
      type: "hist",
    }))
    // very simple linear heuristic: confidence improves ~0.6 per -1pp CPI YoY and worsens ~1.0 per +1pp unemployment
    const monthlyInflEffect = (inflDelta / 12) * 0.6
    const monthlyUnempEffect = (unempDelta / 12) * -1.0
    let cur = last.value
    const now = new Date(last.date)
    for (let i = 1; i <= 12; i++) {
      cur = cur + monthlyInflEffect + monthlyUnempEffect
      const d = new Date(now)
      d.setMonth(d.getMonth() + i)
      items.push({ date: d.toISOString().slice(0, 10), value: cur, type: "forecast" })
    }
    return items
  }, [hist, inflDelta, unempDelta])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Forecast & Projections</CardTitle>
        <CardDescription>Adjust assumptions to see a simple 12-month CCI projection</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="infl">12m change in CPI YoY (percentage points)</Label>
            <Input
              id="infl"
              type="number"
              step="0.1"
              value={inflDelta}
              onChange={(e) => setInflDelta(Number(e.target.value))}
            />
          </div>
          <div>
            <Label htmlFor="unemp">12m change in Unemployment Rate (percentage points)</Label>
            <Input
              id="unemp"
              type="number"
              step="0.1"
              value={unempDelta}
              onChange={(e) => setUnempDelta(Number(e.target.value))}
            />
          </div>
        </div>

        {error ? (
          <div className="text-sm text-red-600">{error}</div>
        ) : (
          <ChartContainer
            className="h-[360px]"
            config={{
              hist: { label: "Historical", color: "hsl(var(--chart-1))" },
              forecast: { label: "Forecast", color: "hsl(var(--chart-2))" },
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecast} margin={{ top: 10, right: 24, left: 8, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(0, 7)} minTickGap={24} />
                <YAxis />
                <Legend />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line type="monotone" dataKey="value" stroke="var(--color-hist)" dot={false} strokeWidth={2} strokeDasharray="0" filter="url(#hist)" />
                <Line
                  type="monotone"
                  dataKey={(d: any) => (d.type === "forecast" ? d.value : undefined)}
                  name="Forecast"
                  stroke="var(--color-forecast)"
                  dot={false}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
