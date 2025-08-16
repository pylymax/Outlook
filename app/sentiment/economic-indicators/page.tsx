"use client"

import useSWR from "swr"
import { SentimentPageLayout } from "@/components/sentiment/sentiment-page-layout"
import type { EconomicIndicatorsData } from "@/types/sentiment"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function EconomicIndicatorsPage() {
  const { data } = useSWR<EconomicIndicatorsData>("/api/sentiment/economic", fetcher, { refreshInterval: 180_000 })

  return (
    <SentimentPageLayout
      title="Economic Indicators"
      description="Snapshot of major macro drivers: GDP growth, unemployment, inflation, and the policy rate."
      whatItShows={
        <ul>
          <li>Strong macro ➝ greed/optimism</li>
          <li>Weak macro ➝ fear/caution</li>
        </ul>
      }
      insights={
        <p>
          Macro data sets the backdrop for risk assets. Combine with market-derived indicators (VIX, spreads) to gauge
          regime changes.
        </p>
      }
      metric={
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-muted-foreground">GDP YoY</div>
            <div className="text-xl font-semibold">{data ? `${data.gdpYoY.toFixed(1)}%` : "—"}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Unemployment</div>
            <div className="text-xl font-semibold">{data ? `${data.unemployment.toFixed(1)}%` : "—"}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Inflation YoY</div>
            <div className="text-xl font-semibold">{data ? `${data.inflationYoY.toFixed(1)}%` : "—"}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Fed Funds</div>
            <div className="text-xl font-semibold">{data ? `${data.fedFundsRate.toFixed(2)}%` : "—"}</div>
          </div>
        </div>
      }
    >
      <div className="text-sm text-muted-foreground">
        Last updated {data?.updatedAt ? new Date(data.updatedAt).toLocaleString() : "—"}
      </div>
    </SentimentPageLayout>
  )
}
