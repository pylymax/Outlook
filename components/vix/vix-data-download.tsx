"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Download } from 'lucide-react'
import type { VIXDataPoint } from "@/types/vix-data"
import { useState } from "react"
import { Skeleton } from "@/components/ui/skeleton"

interface VIXDataDownloadProps {
  historicalVIXData?: VIXDataPoint[] | null
  lastUpdated?: string | null
}

export function VIXDataDownload({ historicalVIXData, lastUpdated }: VIXDataDownloadProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDownload = async () => {
    setLoading(true)
    setError(null)
    try {
      const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || ""
      const res = await fetch(`${baseUrl}/api/alpha-vantage-vix?function=TIME_SERIES_DAILY&symbol=^VIX&outputsize=full`)
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || "Failed to fetch historical VIX data for download.")
      }
      const data: VIXDataPoint[] = await res.json()

      if (!data || data.length === 0) {
        setError("No data available to download.")
        return
      }

      // Create CSV content
      let csvContent = "Date,VIX Value\n"
      data.forEach((row) => {
        csvContent += `${row.date},${row.value}\n`
      })

      // Create a Blob and a download link
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.setAttribute("href", url)
      link.setAttribute("download", "historical_vix_data.csv")
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url) // Clean up the URL object
    } catch (err) {
      setError((err as Error).message)
      console.error("Error downloading VIX data:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>VIX Data Download</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Download historical daily VIX data in CSV format for further analysis.
        </p>
        {error && <div className="text-red-500 text-sm">{error}</div>}
        <Button onClick={handleDownload} disabled={loading}>
          {loading ? (
            <>
              <span className="animate-spin mr-2">🌀</span> Downloading...
            </>
          ) : (
            <>
              <Download className="mr-2 h-4 w-4" /> Download CSV
            </>
          )}
        </Button>
        <p className="text-xs text-muted-foreground mt-4">
          Data Source: Alpha Vantage. Last updated: {lastUpdated || "N/A"}
        </p>
      </CardContent>
    </Card>
  )
}
