"use client"

import useSWR from "swr"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { SentimentPageLayout } from "@/components/sentiment/sentiment-page-layout"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { SurveyData } from "@/types/sentiment"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function InvestorSurveysPage() {
  const { data } = useSWR<SurveyData>("/api/sentiment/surveys", fetcher, { refreshInterval: 60_000 })

  return (
    <SentimentPageLayout
      title="Investor Sentiment Surveys (AAII)"
      description="Tracks survey responses of retail investors categorized as bullish, bearish, or neutral."
      whatItShows={
        <ul>
          <li>High bullish ➝ greed/optimism</li>
          <li>High bearish ➝ fear/pessimism</li>
        </ul>
      }
      insights={
        <p>
          Extremes in survey data can be contrarian signals. Use in conjunction with other indicators to avoid false
          positives.
        </p>
      }
      metric={
        <div className="space-y-1">
          <div className="text-2xl font-semibold">{data ? `${data.bullish.toFixed(1)}% bullish` : "—"}</div>
          <div className="text-sm text-muted-foreground">
            {data ? `${data.bearish.toFixed(1)}% bearish • ${data.neutral.toFixed(1)}% neutral` : "—"}
          </div>
        </div>
      }
    >
      <ChartContainer
        config={{
          bullish: { label: "Bullish", color: "hsl(var(--chart-1))" },
          bearish: { label: "Bearish", color: "hsl(var(--chart-2))" },
          neutral: { label: "Neutral", color: "hsl(var(--chart-3))" },
        }}
        className="h-[360px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data?.history ?? []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" minTickGap={24} />
            <YAxis domain={[0, 100]} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="bullish" fill="var(--color-bullish)" name="Bullish %" />
            <Bar dataKey="bearish" fill="var(--color-bearish)" name="Bearish %" />
            <Bar dataKey="neutral" fill="var(--color-neutral)" name="Neutral %" />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
    </SentimentPageLayout>
  )
}
