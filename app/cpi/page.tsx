"use client" // This page needs to be a client component to use useCountry hook

import { EconomicChart } from "@/components/economic-chart"
import { useCountry } from "@/context/country-context"

export default function CPIPage() {
  const { country } = useCountry()

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
      <EconomicChart
        series="CPIAUCSL"
        title="Consumer Price Index"
        unit="Index"
        description="A measure of the average change over time in the prices paid by urban consumers for goods and services"
        country={country}
      />
    </main>
  )
}
