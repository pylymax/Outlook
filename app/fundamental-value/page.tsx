"use client"

import { FundamentalValueChart } from "@/components/fundamental-value-chart"
import FundamentalMetricsTable from "@/components/fundamental-metrics-table"

export default function FundamentalValuePage() {
  return (
    <div className="flex flex-1 flex-col">
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
        <h1 className="text-3xl font-bold tracking-tight" data-page-title>
          Fundamental Value
        </h1>
        <FundamentalValueChart />
        <FundamentalMetricsTable />
      </main>
    </div>
  )
}
