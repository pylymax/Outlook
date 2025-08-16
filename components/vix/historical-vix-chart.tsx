"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
  CartesianGrid,
} from "recharts"
import type { VIXDataPoint } from "@/types/vix-data"
import { format } from "date-fns"
import { Skeleton } from "@/components/ui/skeleton"

interface HistoricalVIXChartProps {
  initialVIXData: VIXDataPoint[] | null
  initialSPXData: VIXDataPoint[] | null
}

type TimeRange = "1D" | "5D" | "1M" | "3M" | "1Y" | "5Y" | "MAX"

const fetchHistoricalData = async (
  symbol: string,
  func: "TIME_SERIES_DAILY" | "TIME_SERIES_INTRADAY",
  interval?: string,
): Promise<VIXDataPoint[]> => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || ""
  let url = `${baseUrl}/api/alpha-vantage-vix?function=${func}&symbol=${symbol}`
  if (interval) url += `&interval=${interval}`

  const res = await fetch(url)
  if (!res.ok) {
    const errorData = await res.json()
    throw new Error(errorData.error || `Failed to fetch historical data for ${symbol}`)
  }
  return res.json()
}

export function HistoricalVIXChart({ initialVIXData, initialSPXData }: HistoricalVIXChartProps) {
  const [vixData, setVixData] = useState<VIXDataPoint[]>(initialVIXData || [])
  const [spxData, setSpxData] = useState<VIXDataPoint[]>(initialSPXData || [])
  const [timeRange, setTimeRange] = useState<TimeRange>("1Y")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Using OVX as a proxy for VIX daily, as Alpha Vantage's ^VIX daily might be limited or require specific setup
      // If ^VIX works directly, replace "OVX" with "^VIX"
      const fetchedVIX = await fetchHistoricalData("^VIX", "TIME_SERIES_DAILY") 
      const fetchedSPX = await fetchHistoricalData("^GSPC", "TIME_SERIES_DAILY") // S&P 500

      setVixData(fetchedVIX)
      setSpxData(fetchedSPX)
    } catch (err) {
      setError((err as Error).message)
      console.error("Error fetching historical VIX/SPX data:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!initialVIXData || !initialSPXData) {
      fetchData()
    } else {
      setLoading(false)
    }
  }, [fetchData, initialVIXData, initialSPXData])

  const filterDataByRange = (data: VIXDataPoint[], range: TimeRange) => {
    if (!data || data.length === 0) return []
    const now = new Date()
    let startDate: Date

    switch (range) {
      case "1D":
        startDate = new Date(now.setDate(now.getDate() - 1))
        return data.filter((d) => new Date(d.date) >= startDate)
      case "5D":
        startDate = new Date(now.setDate(now.getDate() - 5))
        return data.filter((d) => new Date(d.date) >= startDate)
      case "1M":
        startDate = new Date(now.setMonth(now.getMonth() - 1))
        return data.filter((d) => new Date(d.date) >= startDate)
      case "3M":
        startDate = new Date(now.setMonth(now.getMonth() - 3))
        return data.filter((d) => new Date(d.date) >= startDate)
      case "1Y":
        startDate = new Date(now.setFullYear(now.getFullYear() - 1))
        return data.filter((d) => new Date(d.date) >= startDate)
      case "5Y":
        startDate = new Date(now.setFullYear(now.getFullYear() - 5))
        return data.filter((d) => new Date(d.date) >= startDate)
      case "MAX":
      default:
        return data
    }
  }

  const filteredVIXData = filterDataByRange(vixData, timeRange)
  const filteredSPXData = filterDataByRange(spxData, timeRange)

  // Combine data for charting
  const combinedData = filteredVIXData.map((vixPoint) => {
    const spxPoint = filteredSPXData.find((spx) => spx.date === vixPoint.date)
    return {
      date: vixPoint.date,
      vix: vixPoint.value,
      spx: spxPoint ? spxPoint.value : null,
    }
  })

  // Annotations for historical spikes (simplified for example)
  const spikeAnnotations = [
    { date: "2008-10-24", label: "2008 Financial Crisis", value: 80.85 },
    { date: "2020-03-16", label: "COVID Crash", value: 82.69 },
  ]

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border bg-background p-2 text-sm shadow-sm">
          <p className="font-bold">{format(new Date(label), "MMM dd, yyyy")}</p>
          {payload.map((entry: any, index: number) => (
            <p key={`item-${index}`} style={{ color: entry.color }}>
              {`${entry.name}: ${entry.value.toFixed(2)}`}
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  if (loading && combinedData.length === 0) {
    return (
      <Card className="w-full">
        <CardHeader>
          <Skeleton className="h-6 w-3/4" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Historical VIX Chart</CardTitle>
        <div className="flex space-x-2 mt-2">
          {["1D", "5D", "1M", "3M", "1Y", "5Y", "MAX"].map((range) => (
            <Button
              key={range}
              variant={timeRange === range ? "default" : "outline"}
              size="sm"
              onClick={() => setTimeRange(range as TimeRange)}
            >
              {range}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {error ? (
          <div className="text-red-500 text-sm mb-4">{error}</div>
        ) : combinedData.length === 0 ? (
          <div className="text-center text-muted-foreground h-[400px] flex items-center justify-center">
            No historical data available for the selected range.
          </div>
        ) : (
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={combinedData}
                margin={{
                  top: 10,
                  right: 30,
                  left: 20,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(str) => format(new Date(str), "MMM yy")}
                  minTickGap={30}
                  stroke="hsl(var(--foreground))"
                />
                <YAxis yAxisId="left" stroke="hsl(var(--primary))" />
                <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--secondary))" />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="vix"
                  name="VIX"
                  stroke="hsl(var(--primary))"
                  activeDot={{ r: 8 }}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="spx"
                  name="S&P 500"
                  stroke="hsl(var(--secondary))"
                  activeDot={{ r: 8 }}
                  dot={false}
                />
                {spikeAnnotations.map((spike, index) => (
                  <ReferenceLine
                    key={index}
                    x={spike.date}
                    stroke="red"
                    strokeDasharray="3 3"
                    label={{
                      value: spike.label,
                      position: "top",
                      fill: "red",
                      fontSize: 12,
                      offset: 10,
                    }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
