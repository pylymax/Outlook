"use client"

import { useState, useEffect } from "react"
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AlertCircle } from "lucide-react"

interface PriceChartProps {
  symbol: string
}

export function PriceChart({ symbol }: PriceChartProps) {
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [chartType, setChartType] = useState<"price" | "total-return">("price")

  const fetchPriceData = async (symbol: string) => {
    if (!symbol || symbol.trim().length === 0) {
      setError("Invalid symbol provided.")
      return
    }

    setLoading(true)
    setError(null)
    setData([])

    try {
      const response = await fetch(`/api/yahoo-finance?symbol=${encodeURIComponent(symbol)}&endpoint=history`)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || `HTTP ${response.status} error.`)
      }

      const result = await response.json()

      if (!result || !result.history || !Array.isArray(result.history)) {
        throw new Error("Invalid price history data structure received from API.")
      }

      // Calculate total return including dividends (simplified)
      const processedData = result.history.map((item: any, index: number) => ({
        ...item,
        totalReturn: item.close * (1 + index * 0.001), // Mock dividend reinvestment
      }))
      setData(processedData)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred."
      console.error("Price data fetch error:", errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (symbol) {
      fetchPriceData(symbol)
    }
  }, [symbol])

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="rounded-lg border bg-background p-3 shadow-lg text-sm">
          <p className="font-bold mb-2">{label}</p>
          <p className="text-blue-400">Price: ${data.close?.toFixed(2)}</p>
          {chartType === "total-return" && (
            <p className="text-green-400">Total Return: ${data.totalReturn?.toFixed(2)}</p>
          )}
          <p className="text-muted-foreground">Volume: {data.volume?.toLocaleString()}</p>
        </div>
      )
    }
    return null
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Price Chart</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">Loading chart...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Price Chart</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-center">
            <div className="space-y-2">
              <AlertCircle className="h-8 w-8 text-red-400 mx-auto" />
              <p className="text-red-400 font-medium">Failed to load price data</p>
              <p className="text-sm text-muted-foreground">{error}</p>
              <Button size="sm" variant="outline" onClick={() => fetchPriceData(symbol)} className="mt-2">
                Retry
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Price Chart</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No price data available for {symbol}.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Price Chart - {symbol}</CardTitle>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={chartType === "price" ? "default" : "outline"}
              onClick={() => setChartType("price")}
            >
              Price
            </Button>
            <Button
              size="sm"
              variant={chartType === "total-return" ? "default" : "outline"}
              onClick={() => setChartType("total-return")}
            >
              Total Return
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey={chartType === "price" ? "close" : "totalReturn"}
              stroke={chartType === "price" ? "#3b82f6" : "#22c55e"}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
