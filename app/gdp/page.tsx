"use client"

import { EconomicChart } from "@/components/economic-chart"
import { useCountry } from "@/context/country-context"

export default function GDPPage() {
  const { country, setCountry } = useCountry()

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
      <EconomicChart
        series="GDP"
        title="Gross Domestic Product"
        unit="Billions $"
        description="The total monetary or market value of all finished goods and services produced within a country"
        country={country}
      />
    </main>
  )
}
