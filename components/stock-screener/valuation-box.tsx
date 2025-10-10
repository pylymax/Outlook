"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"

interface ValuationBoxProps {
  symbol: string
}

export function ValuationBox({ symbol }: ValuationBoxProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchValuationData = async (symbol: string) => {
    if (!symbol || symbol.trim().length === 0) {
      setError("Invalid symbol provided.")
      return
    }

    setLoading(true)
    setError(null)
    setData(null)

    try {
      const response = await fetch(`/api/yahoo-finance?symbol=${encodeURIComponent(symbol)}&endpoint=info`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP ${response.status} error.`)
      }

      const result = await response.json()

      // Basic validation for expected fields
      if (!result || typeof result.currentPrice === "undefined") {
        throw new Error("Invalid valuation data structure received from API.")
      }

      setData(result)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred."
      console.error("Valuation fetch error:", errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (symbol) {
      fetchValuationData(symbol)
    }
  }, [symbol])

  const getValuationColor = (metric: string, value: number | null) => {
    if (value === null || value === undefined) return "text-muted-foreground"

    switch (metric) {
      case "pe":
        if (value < 15) return "text-green-400"
        if (value > 25) return "text-red-400"
        return "text-yellow-400"
      case "pb":
        if (value < 1.5) return "text-green-400"
        if (value > 3) return "text-red-400"
        return "text-yellow-400"
      case "beta":
        if (value < 1) return "text-green-400"
        if (value > 1.5) return "text-red-400"
        return "text-yellow-400"
      default:
        return "text-foreground"
    }
  }

  const getValuationBadge = (pe: number | null, pb: number | null) => {
    if (pe === null || pb === null) return { text: "Unknown", variant: "secondary" as const }

    const peScore = pe < 15 ? 1 : pe > 25 ? -1 : 0
    const pbScore = pb < 1.5 ? 1 : pb > 3 ? -1 : 0
    const totalScore = peScore + pbScore

    if (totalScore >= 1) return { text: "Undervalued", variant: "default" as const }
    if (totalScore <= -1) return { text: "Overvalued", variant: "destructive" as const }
    return { text: "Fair Value", variant: "secondary" as const }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Quick Valuation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">Loading valuation data...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Quick Valuation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-center">
            <div className="space-y-2">
              <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
              <p className="text-red-400 font-medium">Failed to load valuation data</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button size="sm" variant="outline" onClick={() => fetchValuationData(symbol)} className="mt-2">
                Retry
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || typeof data.currentPrice === "undefined") {
    // Check for a key that should always be present
    return (
      <Card>
        <CardHeader>
          <CardTitle>Quick Valuation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No valuation data available for {symbol}.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const valuationBadge = getValuationBadge(data.trailingPE, data.priceToBook)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Quick Valuation - {symbol}</CardTitle>
          <Badge variant={valuationBadge.variant}>{valuationBadge.text}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className={`text-xl font-bold ${getValuationColor("pe", data.trailingPE)}`}>
              {data.trailingPE !== null ? data.trailingPE.toFixed(1) : "N/A"}
            </div>
            <div className="text-sm text-muted-foreground">P/E Ratio</div>
          </div>
          <div className="text-center">
            <div className={`text-xl font-bold ${getValuationColor("pb", data.priceToBook)}`}>
              {data.priceToBook !== null ? data.priceToBook.toFixed(1) : "N/A"}
            </div>
            <div className="text-sm text-muted-foreground">P/B Ratio</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-lg font-semibold">{data.forwardPE !== null ? data.forwardPE.toFixed(1) : "N/A"}</div>
            <div className="text-sm text-muted-foreground">Forward P/E</div>
          </div>
          <div className="text-center">
            <div className={`text-lg font-semibold ${getValuationColor("beta", data.beta)}`}>
              {data.beta !== null ? data.beta.toFixed(2) : "N/A"}
            </div>
            <div className="text-sm text-muted-foreground">Beta</div>
          </div>
        </div>

        <div className="text-center pt-2">
          <div className="text-2xl font-bold">${data.currentPrice !== null ? data.currentPrice.toFixed(2) : "N/A"}</div>
          <div className="text-sm text-muted-foreground">Current Price</div>
        </div>
      </CardContent>
    </Card>
  )
}
