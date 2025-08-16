"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingDown, Minus, AlertTriangle } from "lucide-react"

interface ValuationData {
  symbol: string
  currentPrice: number
  athPrice: number
  distanceFromATH: number
  rsi: number
  ma50: number
  ma200: number
  volatility: number
  volumeRatio: number
  dominance: number
  dcaScore: number
  dcaSignal: "STRONG_BUY" | "BUY" | "NEUTRAL" | "AVOID"
  dcaColor: string
  indicators: {
    rsiStatus: string
    trendStatus: string
    volatilityStatus: string
  }
}

interface DCAValuationMetricsProps {
  selectedCrypto: "BTC" | "ETH"
}

export default function DCAValuationMetrics({ selectedCrypto }: DCAValuationMetricsProps) {
  const [data, setData] = useState<ValuationData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(`/api/crypto-valuation?symbol=${selectedCrypto}`)
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }
        const result = await response.json()
        setData(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch data")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [selectedCrypto])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading valuation data...</div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-400">Error: {error || "No data available"}</div>
      </div>
    )
  }

  const getSignalIcon = (signal: string) => {
    switch (signal) {
      case "STRONG_BUY":
        return <TrendingDown className="h-5 w-5" />
      case "BUY":
        return <TrendingDown className="h-5 w-5" />
      case "NEUTRAL":
        return <Minus className="h-5 w-5" />
      case "AVOID":
        return <AlertTriangle className="h-5 w-5" />
      default:
        return <Minus className="h-5 w-5" />
    }
  }

  return (
    <div className="space-y-6">
      {/* DCA Score */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-3 mb-2">
          <div style={{ color: data.dcaColor }}>{getSignalIcon(data.dcaSignal)}</div>
          <h3 className="text-2xl font-bold text-white">DCA Score: {data.dcaScore}/100</h3>
        </div>
        <Badge style={{ backgroundColor: data.dcaColor, color: "white" }} className="text-sm px-3 py-1">
          {data.dcaSignal.replace("_", " ")}
        </Badge>
        <p className="text-gray-400 text-sm mt-2">
          {data.dcaScore >= 75
            ? "Excellent buying opportunity - Strong DCA signal"
            : data.dcaScore >= 60
              ? "Good buying opportunity - Consider DCA"
              : data.dcaScore >= 40
                ? "Neutral - Wait for better entry"
                : "Poor buying opportunity - Avoid DCA for now"}
        </p>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="text-sm text-gray-400">Distance from ATH</div>
            <div
              className={`text-lg font-bold ${data.distanceFromATH < -30 ? "text-green-400" : data.distanceFromATH < -10 ? "text-yellow-400" : "text-red-400"}`}
            >
              {data.distanceFromATH.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-500">ATH: ${data.athPrice.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="text-sm text-gray-400">RSI (14-day)</div>
            <div
              className={`text-lg font-bold ${data.rsi < 30 ? "text-green-400" : data.rsi > 70 ? "text-red-400" : "text-gray-300"}`}
            >
              {data.rsi.toFixed(1)}
            </div>
            <div className="text-xs text-gray-500">{data.indicators.rsiStatus}</div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="text-sm text-gray-400">Volatility (30d)</div>
            <div className={`text-lg font-bold ${data.volatility > 5 ? "text-yellow-400" : "text-gray-300"}`}>
              {data.volatility.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-500">{data.indicators.volatilityStatus}</div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800/50 border-gray-700">
          <CardContent className="p-4">
            <div className="text-sm text-gray-400">Market Dominance</div>
            <div className="text-lg font-bold text-gray-300">{data.dominance.toFixed(2)}%</div>
            <div className="text-xs text-gray-500">Total market share</div>
          </CardContent>
        </Card>
      </div>

      {/* Moving Averages */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white text-lg">Moving Averages</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-sm text-gray-400">Current Price</div>
              <div className="text-lg font-bold text-white">${data.currentPrice.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-sm text-gray-400">50-day MA</div>
              <div className={`text-lg font-bold ${data.currentPrice < data.ma50 ? "text-red-400" : "text-green-400"}`}>
                ${data.ma50.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-400">200-day MA</div>
              <div
                className={`text-lg font-bold ${data.currentPrice < data.ma200 ? "text-red-400" : "text-green-400"}`}
              >
                ${data.ma200.toLocaleString()}
              </div>
            </div>
          </div>
          <div className="mt-3">
            <Badge variant="outline" className="text-gray-300 border-gray-600">
              Trend: {data.indicators.trendStatus}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Volume Analysis */}
      <Card className="bg-gray-800/50 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white text-lg">Volume Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-400">Volume vs 30-day Average</div>
              <div
                className={`text-lg font-bold ${data.volumeRatio > 1.5 ? "text-green-400" : data.volumeRatio < 0.5 ? "text-red-400" : "text-gray-300"}`}
              >
                {data.volumeRatio.toFixed(2)}x
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-400">Status</div>
              <div className="text-sm text-gray-300">
                {data.volumeRatio > 1.5 ? "High Volume" : data.volumeRatio < 0.5 ? "Low Volume" : "Normal Volume"}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* DCA Strategy Explanation */}
      <Card className="bg-blue-900/20 border-blue-700/50">
        <CardHeader>
          <CardTitle className="text-blue-300 text-lg">DCA Strategy Guide</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-gray-300 space-y-2">
          <p>
            <strong>Strong Buy (75-100):</strong> Multiple indicators suggest significant undervaluation. Ideal for
            aggressive DCA.
          </p>
          <p>
            <strong>Buy (60-74):</strong> Good entry opportunity with favorable risk/reward. Consider regular DCA.
          </p>
          <p>
            <strong>Neutral (40-59):</strong> Mixed signals. Wait for clearer opportunities or reduce DCA frequency.
          </p>
          <p>
            <strong>Avoid (0-39):</strong> Overvalued conditions. Pause DCA until better entry points emerge.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
