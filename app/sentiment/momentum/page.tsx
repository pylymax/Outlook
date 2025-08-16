"use client"

import useSWR from "swr"
import { Line, LineChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { SentimentPageLayout } from "@/components/sentiment/sentiment-page-layout"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { MomentumData } from "@/types/sentiment"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function MomentumPage() {
  const { data } = useSWR<MomentumData>("/api/sentiment/momentum", fetcher, { refreshInterval: 60_000 })

  return (
    <SentimentPageLayout
      title="Momentum (50/200-day Moving Averages)"
      description="Tracks intermediate and long-term trend via 50-day and 200-day moving averages."
      whatItShows={
        <ul>
          <li>Bullish crossover (50D above 200D) ➝ greed/positive momentum</li>
          <li>Bearish crossover (50D below 200D) ➝ fear/negative momentum</li>
        </ul>
      }
      insights={
        <p>
          Trend-following investors may use crossovers to scale exposure. For long-term investors, persistent alignment
          matters more than one-off crosses.
        </p>
      }
      metric={
        <div className="space-y-1">
          <div className="text-2xl font-semibold capitalize">{data?.crossover ?? "—"}</div>
          <div className="text-xs text-muted-foreground">{data?.symbol ? `Symbol: ${data.symbol}` : ""}</div>
        </div>
      }
    >
      <ChartContainer
        config={{
          price: { label: "Price", color: "hsl(var(--chart-1))" },
          ma50: { label: "MA 50", color: "hsl(var(--chart-2))" },
          ma200: { label: "MA 200", color: "hsl(var(--chart-3))" },
        }}
        className="h-[360px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={
              data
                ? data.priceSeries.map((p) => ({
                    date: p.date,
                    close: p.close,
                    ma50: data.ma50.find((m) => m.date === p.date)?.value ?? null,
                    ma200: data.ma200.find((m) => m.date === p.date)?.value ?? null,
                  }))
                : []
            }
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" minTickGap={24} />
            <YAxis />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line type="monotone" dataKey="close" stroke="var(--color-price)" name="Price" dot={false} />
            <Line type="monotone" dataKey="ma50" stroke="var(--color-ma50)" name="MA 50" dot={false} />
            <Line type="monotone" dataKey="ma200" stroke="var(--color-ma200)" name="MA 200" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartContainer>
    </SentimentPageLayout>
  )
}
