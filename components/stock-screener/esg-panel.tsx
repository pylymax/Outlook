"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"

interface ESGPanelProps {
  symbol: string
}

export function ESGPanel({ symbol }: ESGPanelProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchESGData = async (symbol: string) => {
    if (!symbol || symbol.trim().length === 0) {
      setError("Invalid symbol provided.")
      return
    }

    setLoading(true)
    setError(null)
    setData(null)

    try {
      const response = await fetch(`/api/yahoo-finance?symbol=${encodeURIComponent(symbol)}&endpoint=sustainability`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP ${response.status} error.`)
      }

      const result = await response.json()

      // Assuming sustainability returns an array, take the first item
      const esgData = result && Array.isArray(result) && result.length > 0 ? result[0] : null

      if (!esgData || typeof esgData.esgScore === "undefined") {
        throw new Error("No ESG data found or invalid structure.")
      }

      setData(esgData)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred."
      console.error("ESG data fetch error:", errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (symbol) {
      fetchESGData(symbol)
    }
  }, [symbol])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>ESG / Sustainability Panel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">Loading ESG data...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>ESG / Sustainability Panel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-center">
            <div className="space-y-2">
              <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
              <p className="text-red-400 font-medium">Failed to load ESG data</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button size="sm" variant="outline" onClick={() => fetchESGData(symbol)} className="mt-2">
                Retry
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || typeof data.esgScore === "undefined") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>ESG / Sustainability Panel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No ESG data available for {symbol}.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const esgScores = {
    environment: data.environmentScore,
    social: data.socialScore,
    governance: data.governanceScore,
    total: data.esgScore,
    peerGroupAverage: data.peerGroupAverage,
  }

  const maxScore = 100 // Assuming scores are out of 100 for progress bar

  return (
    <Card>
      <CardHeader>
        <CardTitle>ESG / Sustainability Panel - {symbol}</CardTitle>
        <CardDescription>Environmental, Social, and Governance scores.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col items-center justify-center p-4 bg-muted/20 rounded-lg">
            <div className="text-4xl font-bold text-green-400">{esgScores.total?.toFixed(1) || "N/A"}</div>
            <div className="text-sm text-muted-foreground">Total ESG Score</div>
          </div>
          <div className="flex flex-col items-center justify-center p-4 bg-muted/20 rounded-lg">
            <div className="text-4xl font-bold text-blue-400">{esgScores.peerGroupAverage?.toFixed(1) || "N/A"}</div>
            <div className="text-sm text-muted-foreground">Sector Average</div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm font-medium mb-1">
              <span>Environment Score</span>
              <span>
                {esgScores.environment?.toFixed(1) || "N/A"} / {maxScore}
              </span>
            </div>
            <Progress
              value={esgScores.environment !== null ? (esgScores.environment / maxScore) * 100 : 0}
              className="h-2"
            />
          </div>
          <div>
            <div className="flex justify-between text-sm font-medium mb-1">
              <span>Social Score</span>
              <span>
                {esgScores.social?.toFixed(1) || "N/A"} / {maxScore}
              </span>
            </div>
            <Progress value={esgScores.social !== null ? (esgScores.social / maxScore) * 100 : 0} className="h-2" />
          </div>
          <div>
            <div className="flex justify-between text-sm font-medium mb-1">
              <span>Governance Score</span>
              <span>
                {esgScores.governance?.toFixed(1) || "N/A"} / {maxScore}
              </span>
            </div>
            <Progress
              value={esgScores.governance !== null ? (esgScores.governance / maxScore) * 100 : 0}
              className="h-2"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
