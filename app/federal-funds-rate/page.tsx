"use client"

import { EconomicChart } from "@/components/economic-chart"
import { useCountry } from "@/context/country-context"

export default function FederalFundsRatePage() {
  const { country } = useCountry()

  return (
    <div className="flex flex-col gap-6 p-6">
      <EconomicChart
        series="FEDFUNDS"
        title="Federal Funds Rate"
        unit="%"
        description="The interest rate at which depository institutions lend reserve balances to other institutions overnight"
        country={country}
      />
    </div>
  )
}
