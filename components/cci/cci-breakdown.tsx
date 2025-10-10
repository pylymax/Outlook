"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import { Line, LineChart, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from "recharts"

type Obs = { date: string; value: number }
type Api = { series: { headline: Obs[]; umichCurrent?: Obs[]; umichSent?: Obs[]; umichExpect?: Obs[] }; warnings?: string[]; error?: string }

type Row = { date: string; headline?: number; current?: number; sentiment?: number; expect?: number }

export default function CciBreakdown({ refreshKey = 0 }: { refreshKey?: number }) {
  const [rows, setRows] = useState<Row[]>([])
  const [warning, setWarning] = useState<string | undefined>()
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
        const current = json?.series?.umichCurrent || []
        const sent = json?.series?.umichSent || []
        const expect = json?.series?.umichExpect || []
        const byDate: Record<string, Row> = {}
        cci.forEach((o) => (byDate[o.date] = { ...(byDate[o.date] || { date: o.date }), headline: o.value }))
        current.forEach((o) => (byDate[o.date] = { ...(byDate[o.date] || { date: o.date }), current: o.value }))
        sent.forEach((o) => (byDate[o.date] = { ...(byDate[o.date] || { date: o.date }), sentiment: o.value }))
        expect.forEach((o) => (byDate[o.date] = { ...(byDate[o.date] || { date: o.date }), expect: o.value }))
        const merged = Object.values(byDate).sort((a, b) => (a.date < b.date ? -1 : 1))
        if (!aborted) {
          setRows(merged)
          setWarning(json?.warnings?.length ? json.warnings.join(" • ") : undefined)
        }
      } catch (e: any) {
        if (!aborted) setError(e?.message || "Failed to load breakdown")
      }
    })()
    return () => {
      aborted = true
    }
  }, [refreshKey])

  return (
    <Card>
      <CardHeader>
        <CardTitle>CCI Breakdown</CardTitle>
        <CardDescription>Headline confidence with UMich subcomponents (Current Conditions, Expectations, Sentiment)</CardDescription>
      </CardHeader>
      <CardContent className="h-[420px] space-y-3">
        <ChartContainer
          config={{
            headline: { label: "Headline CCI", color: "hsl(var(--chart-1))" },
            current: { label: "UMich Current Conditions", color: "hsl(var(--chart-2))" },
            expect: { label: "UMich Expectations", color: "hsl(var(--chart-3))" },
            sentiment: { label: "UMich Sentiment", color: "hsl(var(--chart-4))" },
          }}
          className="h-full"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 10, right: 24, left: 8, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tickFormatter={(d) => d.slice(0, 7)} minTickGap={24} />
              <YAxis />
              <Legend />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line type="monotone" dataKey="headline" stroke="var(--color-headline)" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="current" stroke="var(--color-current)" dot={false} strokeWidth={1.5} />
              <Line type="monotone" dataKey="expect" stroke="var(--color-expect)" dot={false} strokeWidth={1.5} />
              <Line type="monotone" dataKey="sentiment" stroke="var(--color-sentiment)" dot={false} strokeWidth={1.5} />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
        {warning && <div className="text-xs text-amber-600">{warning}</div>}
        {error && <div className="text-sm text-red-600">{error}</div>}
      </CardContent>
    </Card>
  )
}
