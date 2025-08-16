"use client"

import useSWR from "swr"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { SentimentPageLayout } from "@/components/sentiment/sentiment-page-layout"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { PutCallData } from "@/types/sentiment"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function PutCallRatioPage() {
  const { data } = useSWR<PutCallData>("/api/sentiment/put-call", fetcher, { refreshInterval: 60_000 })

  return (
    <SentimentPageLayout
      title="Put/Call Ratio"
      description="Compares put option volume to call option volume. Elevated ratios suggest fear; depressed ratios suggest greed."
      whatItShows={
        <ul>
          <li>High ratio ➝ fear and bearish sentiment</li>
          <li>Low ratio ➝ greed and bullish sentiment</li>
        </ul>
      }
      insights={
        <p>
          Extreme readings can precede reversals. Long-term investors may consider rebalancing when the ratio reaches
          historically stretched levels.
        </p>
      }
      metric={
        <div className="text-4xl font-semibold tabular-nums">
          {data ? data.current.toFixed(2) : "—"}
          <span className="ml-1 text-sm font-normal text-muted-foreground">current</span>
        </div>
      }
    >
      <ChartContainer
        config={{
          ratio: { label: "Put/Call Ratio", color: "hsl(var(--chart-1))" },
        }}
        className="h-[360px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data?.series ?? []}>
            <defs>
              <linearGradient id="pc-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-ratio)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-ratio)" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" minTickGap={24} />
            <YAxis domain={["auto", "auto"]} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="value"
              stroke="var(--color-ratio)"
              fill="url(#pc-fill)"
              name="Put/Call Ratio"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartContainer>
    </SentimentPageLayout>
  )
}
