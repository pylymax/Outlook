"use client"

import { useState } from "react"
import { StockSearch } from "@/components/stock-screener/stock-search"
import { PriceChart } from "@/components/stock-screener/price-chart"
import { DividendScorecard } from "@/components/stock-screener/dividend-scorecard"
import { EarningsTracker } from "@/components/stock-screener/earnings-tracker"
import { ValuationBox } from "@/components/stock-screener/valuation-box"
import { useCountry } from "@/context/country-context"
import { OptionsChain } from "@/components/stock-screener/options-chain"
import { HoldersPanel } from "@/components/stock-screener/holders-panel"
import { ESGPanel } from "@/components/stock-screener/esg-panel"

export default function StockScreenerPage() {
  const { country, setCountry } = useCountry()
  const [currentSymbol, setCurrentSymbol] = useState("AAPL")

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl" data-page-title>
          Stock Analysis
        </h1>
        <p className="text-lg leading-8 text-gray-400">Comprehensive stock analysis powered by multiple data sources</p>
      </div>

      <StockSearch onSymbolChange={setCurrentSymbol} />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <PriceChart symbol={currentSymbol} />
        </div>

        <DividendScorecard symbol={currentSymbol} />
        <EarningsTracker symbol={currentSymbol} />

        <div className="lg:col-span-2">
          <ValuationBox symbol={currentSymbol} />
        </div>

        <div className="lg:col-span-2">
          <OptionsChain symbol={currentSymbol} />
        </div>
        <div className="lg:col-span-2">
          <HoldersPanel symbol={currentSymbol} />
        </div>
        <div className="lg:col-span-2">
          <ESGPanel symbol={currentSymbol} />
        </div>
      </div>

      <div className="text-center text-xs text-muted-foreground mt-8 p-4 border-t">
        <p>
          This dashboard demonstrates the features outlined in your specification. In production, integrate with the
          actual yfinance Python library via a backend API.
        </p>
      </div>
    </div>
  )
}
