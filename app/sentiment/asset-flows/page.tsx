"use client"

import useSWR from "swr"
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis } from "recharts"
import { SentimentPageLayout } from "@/components/sentiment/sentiment-page-layout"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { AssetFlowsData } from "@/types/sentiment"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function AssetFlowsPage() {
  const { data } = useSWR<AssetFlowsData>("/api/sentiment/flows", fetcher, { refreshInterval: 120_000 })

  return (
    <SentimentPageLayout
      title="Asset Flows (Money Flow)"
      description="Tracks capital moving between equities, bonds, and commodities to infer risk appetite."
      whatItShows={
        <ul>
          <li>Flows into stocks ➝ greed and risk-on</li>
          <li>Flows into bonds ➝ fear and risk-off</li>
        </ul>
      }
      insights={
        <p>
          Sustained flow trends can reinforce price momentum. Beware of short-lived rotation whipsaws during high
          volatility.
        </p>
      }
      metric={
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Equity</span>
            <span className="font-semibold">{data ? formatUsd(data.equityFlow) : "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Bond</span>
            <span className="font-semibold">{data ? formatUsd(data.bondFlow) : "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Commodity</span>
            <span className="font-semibold">{data ? formatUsd(data.commodityFlow) : "—"}</span>
          </div>
        </div>
      }
    >
      <ChartContainer
        config={{
          equityFlow: { label: "Equity", color: "hsl(var(--chart-1))" },
          bondFlow: { label: "Bond", color: "hsl(var(--chart-2))" },
          commodityFlow: { label: "Commodity", color: "hsl(var(--chart-3))" },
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
              dataKey="equityFlow"
              stroke="var(--color-equityFlow)"
              fill="var(--color-equityFlow)"
              fillOpacity={0.15}
              name="Equity"
            />
            <Area
              type="monotone"
              dataKey="bondFlow"
              stroke="var(--color-bondFlow)"
              fill="var(--color-bondFlow)"
              fillOpacity={0.15}
              name="Bond"
            />
            <Area
              type="monotone"
              dataKey="commodityFlow"
              stroke="var(--color-commodityFlow)"
              fill="var(--color-commodityFlow)"
              fillOpacity={0.15}
              name="Commodity"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartContainer>
    </SentimentPageLayout>
  )
}

function formatUsd(n: number) {
  const sign = n >= 0 ? "" : "-"
  const val = Math.abs(n)
  return `${sign}$${(val / 1_000_000_000).toFixed(2)}B`
}
