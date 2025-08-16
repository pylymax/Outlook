"use client"

import useSWR from "swr"
import Link from "next/link"
import { IndicatorCard } from "@/components/sentiment/indicator-card"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ChartContainer } from "@/components/ui/chart"
import { ResponsiveContainer, RadialBarChart, RadialBar, PolarAngleAxis } from "recharts"
import type { FearGreedIndex } from "@/types/sentiment"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function FearGreedPage() {
  const { data } = useSWR<FearGreedIndex>("/api/sentiment/index", fetcher, { refreshInterval: 60_000 })
  const score = data?.score0to100 ?? 50

  const radialData = [{ name: "FG", value: score, fill: "hsl(var(--primary))" }]

  return (
    <main className="container mx-auto max-w-6xl px-4 py-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Fear & Greed Index</CardTitle>
              <CardDescription>
                Composite market sentiment score (0 = extreme fear, 100 = extreme greed)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <IndicatorCard
                  title="VIX (Volatility)"
                  value={data?.components?.vix?.toFixed(0) ?? "—"}
                  subtitle="/ 100"
                  intent={
                    (data?.components?.vix ?? 50) < 40
                      ? "greed"
                      : (data?.components?.vix ?? 60) > 60
                        ? "fear"
                        : "neutral"
                  }
                  href="/vix"
                />
                <IndicatorCard
                  title="Put/Call Ratio"
                  value={data?.components?.putCall?.toFixed(0) ?? "—"}
                  subtitle="/ 100"
                  intent={
                    (data?.components?.putCall ?? 50) > 60
                      ? "fear"
                      : (data?.components?.putCall ?? 40) < 40
                        ? "greed"
                        : "neutral"
                  }
                  href="/sentiment/put-call-ratio"
                />
                <IndicatorCard
                  title="Market Breadth"
                  value={data?.components?.breadth?.toFixed(0) ?? "—"}
                  subtitle="/ 100"
                  intent={
                    (data?.components?.breadth ?? 50) < 40
                      ? "fear"
                      : (data?.components?.breadth ?? 60) > 60
                        ? "greed"
                        : "neutral"
                  }
                  href="/sentiment/market-breadth"
                />
                <IndicatorCard
                  title="Investor Surveys"
                  value={data?.components?.surveys?.toFixed(0) ?? "—"}
                  subtitle="/ 100"
                  intent={
                    (data?.components?.surveys ?? 50) > 60
                      ? "greed"
                      : (data?.components?.surveys ?? 40) < 40
                        ? "fear"
                        : "neutral"
                  }
                  href="/sentiment/investor-surveys"
                />
                <IndicatorCard
                  title="Credit Spreads"
                  value={data?.components?.creditSpreads?.toFixed(0) ?? "—"}
                  subtitle="/ 100"
                  intent={
                    (data?.components?.creditSpreads ?? 50) < 40
                      ? "greed"
                      : (data?.components?.creditSpreads ?? 60) > 60
                        ? "fear"
                        : "neutral"
                  }
                  href="/sentiment/credit-spreads"
                />
                <IndicatorCard
                  title="Momentum (MAs)"
                  value={data?.components?.momentum?.toFixed(0) ?? "—"}
                  subtitle="/ 100"
                  intent={
                    (data?.components?.momentum ?? 50) < 40
                      ? "fear"
                      : (data?.components?.momentum ?? 60) > 60
                        ? "greed"
                        : "neutral"
                  }
                  href="/sentiment/momentum"
                />
                <IndicatorCard
                  title="Economic Indicators"
                  value={data?.components?.economic?.toFixed(0) ?? "—"}
                  subtitle="/ 100"
                  intent={
                    (data?.components?.economic ?? 50) < 40
                      ? "fear"
                      : (data?.components?.economic ?? 60) > 60
                        ? "greed"
                        : "neutral"
                  }
                  href="/sentiment/economic-indicators"
                />
                <IndicatorCard
                  title="Asset Flows"
                  value={data?.components?.flows?.toFixed(0) ?? "—"}
                  subtitle="/ 100"
                  intent={
                    (data?.components?.flows ?? 50) < 40
                      ? "fear"
                      : (data?.components?.flows ?? 60) > 60
                        ? "greed"
                        : "neutral"
                  }
                  href="/sentiment/asset-flows"
                />
                <IndicatorCard
                  title="Gold & Oil"
                  value={data?.components?.goldOil?.toFixed(0) ?? "—"}
                  subtitle="/ 100"
                  intent={
                    (data?.components?.goldOil ?? 50) > 60
                      ? "fear"
                      : (data?.components?.goldOil ?? 40) < 40
                        ? "greed"
                        : "neutral"
                  }
                  href="/sentiment/gold-oil"
                />
              </div>
            </CardContent>
          </Card>
        </div>
        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Current Score</CardTitle>
              <CardDescription>Auto-refreshes every minute</CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer
                config={{
                  fg: { label: "Fear & Greed", color: "hsl(var(--primary))" },
                }}
                className="mx-auto h-[240px] w-full"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <RadialBarChart data={radialData} startAngle={180} endAngle={0} innerRadius="70%" outerRadius="100%">
                    <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                    <RadialBar dataKey="value" background cornerRadius={10} />
                  </RadialBarChart>
                </ResponsiveContainer>
              </ChartContainer>
              <div className="mt-4 text-center text-2xl font-semibold tabular-nums">{score.toFixed(0)}</div>
              <div className="mt-1 text-center text-xs text-muted-foreground">
                Updated {data?.updatedAt ? new Date(data.updatedAt).toLocaleString() : "—"}
              </div>
              <div className="mt-4 text-center text-sm">
                <Link className="underline underline-offset-4" href="/vix">
                  Explore the VIX detail →
                </Link>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  )
}
