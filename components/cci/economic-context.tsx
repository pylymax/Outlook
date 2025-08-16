"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Line, LineChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from "recharts"

type Obs = { date: string; value: number }
type Api = { series: { headline: Obs[]; cpiYoY?: Obs[] }; warnings?: string[]; error?: string }

export default function EconomicContext({ refreshKey = 0 }: { refreshKey?: number }) {
  const [rows, setRows] = useState<{ date: string; headline?: number; cpiYoY?: number }[]>([])
  const [error, setError] = useState<string | undefined>()

  useEffect(() => {
    let aborted = false
    ;(async () => {
      try {
        const res = await fetch(`/api/cci?range=10Y`, { cache: "no-store" })
        const ct = res.headers.get("content-type") || ""
        const text = await res.text()
        if (!ct.includes("application/json")) throw new Error(`Non-JSON response (${res.status})`)
        const json = JSON.parse(text) as Api
        if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`)
        const cci = json?.series?.headline || []
        const cpiYoY = json?.series?.cpiYoY || []
        const byDate: Record<string, { date: string; headline?: number; cpiYoY?: number }> = {}
        cci.forEach((o) => (byDate[o.date] = { ...(byDate[o.date] || { date: o.date }), headline: o.value }))
        cpiYoY.forEach((o) => (byDate[o.date] = { ...(byDate[o.date] || { date: o.date }), cpiYoY: o.value }))
        const merged = Object.values(byDate).sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-180)
        if (!aborted) setRows(merged)
      } catch (e: any) {
        if (!aborted) setError(e?.message || "Failed to load context")
      }
    })()
    return () => {
      aborted = true
    }
  }, [refreshKey])

  const chartData = useMemo(() => rows, [rows])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Economic Context</CardTitle>
        <CardDescription>Compare Consumer Confidence with CPI YoY inflation</CardDescription>
      </CardHeader>
      <CardContent className="h-[420px]">
        {error ? (
          <div className="text-sm text-red-600">{error}</div>
        ) : (
          <ChartContainer
            className="h-full"
            config={{
              headline: { label: "Headline Confidence", color: "hsl(var(--chart-1))" },
              cpiYoY: { label: "CPI YoY %", color: "hsl(var(--chart-2))" },
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 24, left: 8, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(0, 7)} minTickGap={24} />
                <YAxis />
                <Legend />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line type="monotone" dataKey="headline" stroke="var(--color-headline)" dot={false} strokeWidth={2} />
                <Line type="monotone" dataKey="cpiYoY" stroke="var(--color-cpiYoY)" dot={false} strokeWidth={1.5} />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
