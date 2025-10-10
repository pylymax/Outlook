"use client"

import CciOverview from "@/components/cci/cci-overview"
import CciLiveCard from "@/components/cci/cci-live-card"
import CciLineChart from "@/components/cci/cci-line-chart"
import CciTrends from "@/components/cci/cci-trends"
import CciBreakdown from "@/components/cci/cci-breakdown"
import CciForecast from "@/components/cci/cci-forecast"
import EconomicContext from "@/components/cci/economic-context"
import RetailInvestorInsights from "@/components/cci/retail-investor-insights"
import DataDownload from "@/components/cci/data-download"
import { Button } from "@/components/ui/button"
import { RotateCw } from 'lucide-react'
import { useState } from "react"

export default function ConsumerConfidenceIndexPage() {
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <main className="mx-auto max-w-[1400px] px-8 py-10">
      <div className="block lg:hidden mb-6 rounded-md border p-4 text-sm">
        This dashboard is optimized for desktop screens. Please view on a larger display for the best experience.
      </div>

      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Consumer Confidence Index (CCI)</h1>
          <p className="text-muted-foreground mt-2 max-w-3xl">
            Track the latest consumer confidence, explore historical trends, and see how sentiment may influence retail
            spending and markets.
          </p>
        </div>
        <Button onClick={() => setRefreshKey((k) => k + 1)} variant="outline" className="hidden lg:inline-flex">
          <RotateCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      <section className="grid grid-cols-12 gap-6">
        <div className="col-span-8">
          <CciOverview />
        </div>
        <div className="col-span-4">
          <CciLiveCard refreshKey={refreshKey} />
        </div>
      </section>

      <section className="mt-8 grid grid-cols-12 gap-6">
        <div className="col-span-7">
          <CciLineChart refreshKey={refreshKey} />
        </div>
        <div className="col-span-5">
          <CciTrends refreshKey={refreshKey} />
        </div>
      </section>

      <section className="mt-8 grid grid-cols-12 gap-6">
        <div className="col-span-7">
          <CciBreakdown refreshKey={refreshKey} />
        </div>
        <div className="col-span-5">
          <EconomicContext refreshKey={refreshKey} />
        </div>
      </section>

      <section className="mt-8 grid grid-cols-12 gap-6">
        <div className="col-span-7">
          <CciForecast refreshKey={refreshKey} />
        </div>
        <div className="col-span-5">
          <RetailInvestorInsights />
        </div>
      </section>

      <section className="mt-8">
        <DataDownload />
      </section>

      <p className="mt-6 text-xs text-muted-foreground">
        Data aggregated via /api/cci with robust error handling and JSON validation. This models expected errors as
        return values and guards JSON parsing per Next.js guidance. [^5]
      </p>
    </main>
  )
}
