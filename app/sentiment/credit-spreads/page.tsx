"use client"

import useSWR from "swr"
import { Line, LineChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { SentimentPageLayout } from "@/components/sentiment/sentiment-page-layout"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { CreditSpreadsData } from "@/types/sentiment"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function CreditSpreadsPage() {
  const { data } = useSWR<CreditSpreadsData>("/api/sentiment/credit-spreads", fetcher, { refreshInterval: 60_000 })

  return (
    <SentimentPageLayout
      title="Credit Spreads (Junk vs. Investment Grade)"
      description="Difference in yields between high-yield (junk) and investment-grade bonds. Wider spreads reflect fear; narrow spreads reflect greed."
      whatItShows={
        <ul>
          <li>Wider spreads ➝ fear and risk aversion</li>
          <li>Narrow spreads ➝ greed and risk-taking</li>
        </ul>
      }
      insights={
        <p>
          Spreads often widen ahead of equity drawdowns. Consider reducing risk when spreads trend persistently higher.
        </p>
      }
      metric={
        <div className="text-4xl font-semibold tabular-nums">{data ? `${data.spreadBps.toFixed(0)} bps` : "—"}</div>
      }
    >
      <ChartContainer
        config={{
          spread: { label: "Credit Spread (bps)", color: "hsl(var(--chart-4))" },
        }}
        className="h-[360px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data?.series ?? []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" minTickGap={24} />
            <YAxis />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line type="monotone" dataKey="value" stroke="var(--color-spread)" name="Spread (bps)" />
          </LineChart>
        </ResponsiveContainer>
      </ChartContainer>
    </SentimentPageLayout>
  )
}
