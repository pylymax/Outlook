"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"

interface DividendScorecardProps {
  symbol: string
}

export function DividendScorecard({ symbol }: DividendScorecardProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchDividendData = async (symbol: string) => {
    if (!symbol || symbol.trim().length === 0) {
      setError("Invalid symbol provided.")
      return
    }

    setLoading(true)
    setError(null)
    setData(null)

    try {
      const response = await fetch(`/api/yahoo-finance?symbol=${encodeURIComponent(symbol)}&endpoint=dividends`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP ${response.status} error.`)
      }

      const result = await response.json()

      if (!result || !result.dividends || !Array.isArray(result.dividends)) {
        throw new Error("Invalid dividend data structure received from API.")
      }

      setData(result)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred."
      console.error("Dividend data fetch error:", errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (symbol) {
      fetchDividendData(symbol)
    }
  }, [symbol])

  const getDaysUntilExDate = (exDate: string) => {
    if (!exDate) return null
    const today = new Date()
    const ex = new Date(exDate)
    const diffTime = ex.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Dividend Scorecard</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">Loading dividend data...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Dividend Scorecard</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-center">
            <div className="space-y-2">
              <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
              <p className="text-red-400 font-medium">Failed to load dividend data</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button size="sm" variant="outline" onClick={() => fetchDividendData(symbol)} className="mt-2">
                Retry
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || !data.dividends || data.dividends.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Dividend Scorecard</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No dividend data available for {symbol}.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const daysUntilEx = getDaysUntilExDate(data.nextExDate)
  const recentDividends = data.dividends.slice(-4)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dividend Scorecard - {symbol}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-green-400">{(data.yield * 100).toFixed(2)}%</div>
            <div className="text-sm text-muted-foreground">Current Yield</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-400">{(data.growthRate * 100).toFixed(1)}%</div>
            <div className="text-sm text-muted-foreground">5-Year CAGR</div>
          </div>
        </div>

        <div className="text-center">
          {daysUntilEx !== null && (
            <Badge variant={daysUntilEx <= 30 && daysUntilEx > 0 ? "destructive" : "secondary"}>
              {daysUntilEx > 0 ? `${daysUntilEx} days until ex-date` : "Ex-date passed"}
            </Badge>
          )}
          <div className="text-sm text-muted-foreground mt-1">Next Ex-Date: {data.nextExDate || "N/A"}</div>
        </div>

        <div>
          <h4 className="font-semibold mb-2">Recent Dividends</h4>
          <div className="space-y-2">
            {recentDividends.map((div: any, index: number) => (
              <div key={index} className="flex justify-between text-sm">
                <span>{div.date}</span>
                <span className="font-mono">${(div.amount || 0).toFixed(3)}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
