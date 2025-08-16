"use client" // This page needs to be a client component to use useCountry hook

import { FedLiquidityChart } from "@/components/fed-liquidity-chart"
import { useCountry } from "@/context/country-context" // Import useCountry

export default function FedLiquidityPage() {
  const { country, setCountry } = useCountry()

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
      <FedLiquidityChart country={country} />
    </main>
  )
}
