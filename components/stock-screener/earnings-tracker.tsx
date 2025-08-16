"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CalendarDays, AlertCircle } from "lucide-react"

interface EarningsTrackerProps {
  symbol: string
}

export function EarningsTracker({ symbol }: EarningsTrackerProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchEarningsData = async (symbol: string) => {
    if (!symbol || symbol.trim().length === 0) {
      setError("Invalid symbol provided.")
      return
    }

    setLoading(true)
    setError(null)
    setData(null)

    try {
      const response = await fetch(`/api/yahoo-finance?symbol=${encodeURIComponent(symbol)}&endpoint=earnings`)

      if (!response.ok) {
        // If response is not OK, it means the Node.js API route returned an error.
        // This error should already be in JSON format from our API route.
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP ${response.status} error.`)
      }

      // If response is OK, it should be the data directly from the Python script's 'data' field.
      const result = await response.json()

      // We still need to validate the structure of the *data* received.
      if (!result || !result.earnings || !Array.isArray(result.earnings)) {
        throw new Error("Invalid earnings data structure received from API.")
      }

      setData(result)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred."
      console.error("Earnings fetch error:", errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (symbol) {
      fetchEarningsData(symbol)
    }
  }, [symbol])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Earnings & Guidance Tracker</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">Loading earnings data...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Earnings & Guidance Tracker</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-center">
            <div className="space-y-2">
              <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
              <p className="text-red-400 font-medium">Failed to load earnings data</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button size="sm" variant="outline" onClick={() => fetchEarningsData(symbol)} className="mt-2">
                Retry
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || !data.earnings || data.earnings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Earnings & Guidance Tracker</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No earnings data available for {symbol}.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Earnings Tracker - {symbol}</CardTitle>
          <Button size="sm" variant="outline">
            <CalendarDays className="h-4 w-4 mr-2" />
            Add to Calendar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className="text-lg font-semibold">Next Earnings: {data.nextEarningsDate || "TBD"}</div>
          <div className="text-sm text-muted-foreground">Consensus: ${(data.consensus || 0).toFixed(2)}</div>
        </div>

        <div>
          <h4 className="font-semibold mb-3">Recent Earnings</h4>
          <div className="space-y-3">
            {data.earnings
              .slice(-4)
              .reverse()
              .map((earning: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/20">
                  <div>
                    <div className="font-medium">{earning.date}</div>
                    <div className="text-sm text-muted-foreground">
                      Actual: ${(earning.actual || 0).toFixed(2)} | Est: ${(earning.estimate || 0).toFixed(2)}
                    </div>
                  </div>
                  <Badge variant={(earning.surprise || 0) > 0 ? "default" : "destructive"}>
                    {(earning.surprise || 0) > 0 ? "Beat" : "Miss"} by ${Math.abs(earning.surprise || 0).toFixed(2)}
                  </Badge>
                </div>
              ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
