"use client"

import useSWR from "swr"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { SentimentPageLayout } from "@/components/sentiment/sentiment-page-layout"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { BreadthData } from "@/types/sentiment"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function MarketBreadthPage() {
  const { data } = useSWR<BreadthData>("/api/sentiment/breadth", fetcher, { refreshInterval: 60_000 })

  return (
    <SentimentPageLayout
      title="Market Breadth (Advance/Decline)"
      description="Tracks the number of advancing vs. declining stocks and the cumulative A/D line for broadness of participation."
      whatItShows={
        <ul>
          <li>Strong breadth ➝ greed: broad-based market strength</li>
          <li>Weak breadth ➝ fear: declines dominate advances</li>
        </ul>
      }
      insights={
        <p>
          Divergences between price and breadth can warn of trend fatigue. Sustained strong breadth supports durable
          uptrends.
        </p>
      }
      metric={
        <div className="space-y-1">
          <div className="text-2xl font-semibold">{data ? `${data.advancers.toLocaleString()} advancers` : "—"}</div>
          <div className="text-sm text-muted-foreground">
            {data ? `${data.decliners.toLocaleString()} decliners` : "—"}
          </div>
        </div>
      }
    >
      <ChartContainer
        config={{
          adLine: { label: "A/D Line", color: "hsl(var(--chart-2))" },
        }}
        className="h-[360px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data?.series ?? []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" minTickGap={24} />
            <YAxis />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="adLine"
              stroke="var(--color-adLine)"
              fill="var(--color-adLine)"
              fillOpacity={0.15}
              name="A/D Line"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartContainer>
    </SentimentPageLayout>
  )
}
