"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useCountry } from "@/context/country-context"
import { useEffect, useState } from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  Legend,
} from "recharts"
import { cn } from "@/lib/utils"

interface DataPoint {
  date: string
  value: number
  timestamp: number
  isProjection?: boolean
}

interface ChartDataPoint {
  date: string
  timestamp: number
  historical?: number
  projection?: number
}

interface FredObservation {
  date: string
  value: string
}

// Simple linear regression implementation
function linearRegression(data: [number, number][]): { slope: number; intercept: number } {
  const n = data.length
  if (n < 2) return { slope: 0, intercept: 0 }

  const sumX = data.reduce((sum, [x]) => sum + x, 0)
  const sumY = data.reduce((sum, [, y]) => sum + y, 0)
  const sumXY = data.reduce((sum, [x, y]) => sum + x * y, 0)
  const sumXX = data.reduce((sum, [x]) => sum + x * x, 0)

  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
  const intercept = (sumY - slope * sumX) / n

  return { slope, intercept }
}

const UNEMPLOYMENT_SERIES_MAP = {
  us: "UNRATE",
  ca: "LRUNTTTTCAM156S", // Updated to working Canadian series
}

export default function UnemploymentRatePage() {
  const { country } = useCountry()
  const [data, setData] = useState<DataPoint[]>([])
  const [chartData, setChartData] = useState<ChartDataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [chartType, setChartType] = useState<"dots" | "line">("line")
  const [timeframe, setTimeframe] = useState(5)

  const fetchFredData = async (
    fredSeriesId: string,
    startDate: string,
    endDate: string,
  ): Promise<FredObservation[]> => {
    const url = `/api/fred?series=${fredSeriesId}&start=${startDate}&end=${endDate}`
    try {
      const response = await fetch(url)
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(`API request failed: ${response.status} - ${errorData.error || "Unknown error"}`)
      }
      const data = await response.json()
      if (!data.observations || data.observations.length === 0) {
        throw new Error(`No data available for series: ${fredSeriesId}`)
      }
      return data.observations || []
    } catch (error) {
      console.error(`Error fetching FRED data for ${fredSeriesId}:`, error)
      throw error
    }
  }

  const generateProjections = (historicalData: DataPoint[]): DataPoint[] => {
    if (historicalData.length < 2) return []

    const projections: DataPoint[] = []
    const lastPoint = historicalData[historicalData.length - 1]
    const lastDate = new Date(lastPoint.date)

    // Use the last 12 months of historical data for linear regression
    const regressionWindow = Math.min(12, historicalData.length)
    const recentHistorical = historicalData.slice(-regressionWindow)

    if (recentHistorical.length < 2) {
      return []
    }

    const regressionData: [number, number][] = recentHistorical.map((point, index) => [index, point.value])
    const { slope, intercept } = linearRegression(regressionData)

    // Project forward for 24 months
    for (let i = 1; i <= 24; i++) {
      const projectionDate = new Date(lastDate)
      projectionDate.setMonth(projectionDate.getMonth() + i)

      const xValueForPrediction = regressionWindow - 1 + i
      const projectedValue = slope * xValueForPrediction + intercept

      // Add some noise for natural look
      const noise = (Math.random() - 0.5) * Math.abs(projectedValue) * 0.02
      projections.push({
        date: projectionDate.toISOString().split("T")[0],
        value: Math.max(0, projectedValue + noise),
        timestamp: projectionDate.getTime(),
        isProjection: true,
      })
    }

    return projections
  }

  const prepareChartData = (historicalData: DataPoint[], projectionData: DataPoint[]): ChartDataPoint[] => {
    const chartPoints: ChartDataPoint[] = []

    // Add historical data
    historicalData.forEach((point) => {
      chartPoints.push({
        date: point.date,
        timestamp: point.timestamp,
        historical: point.value,
        projection: undefined,
      })
    })

    // Add connecting point
    if (historicalData.length > 0) {
      const lastHistorical = historicalData[historicalData.length - 1]
      chartPoints.push({
        date: lastHistorical.date,
        timestamp: lastHistorical.timestamp,
        historical: undefined,
        projection: lastHistorical.value,
      })
    }

    // Add projections
    projectionData.forEach((point) => {
      chartPoints.push({
        date: point.date,
        timestamp: point.timestamp,
        historical: undefined,
        projection: point.value,
      })
    })

    return chartPoints.sort((a, b) => a.timestamp - b.timestamp)
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError(null)
      const now = new Date()
      const endDate = now.toISOString().split("T")[0]
      const start = new Date(new Date().setFullYear(now.getFullYear() - timeframe))
      const startDate = start.toISOString().split("T")[0]

      const fredSeriesId = UNEMPLOYMENT_SERIES_MAP[country]

      try {
        const observations = await fetchFredData(fredSeriesId, startDate, endDate)

        if (!observations || observations.length === 0) {
          throw new Error(`No data available for series ${fredSeriesId}`)
        }

        const historicalData: DataPoint[] = observations
          .filter((obs) => obs.value !== "." && !isNaN(Number.parseFloat(obs.value)))
          .map((obs) => ({
            date: obs.date,
            value: Number.parseFloat(obs.value),
            timestamp: new Date(obs.date).getTime(),
            isProjection: false,
          }))
          .sort((a, b) => a.timestamp - b.timestamp)

        if (historicalData.length === 0) {
          throw new Error(`No valid data points found for series ${fredSeriesId}`)
        }

        const projections = generateProjections(historicalData)
        const allData = [...historicalData, ...projections]
        const preparedChartData = prepareChartData(historicalData, projections)

        setData(allData)
        setChartData(preparedChartData)
      } catch (error) {
        console.error("Error loading data:", error)
        setError(error instanceof Error ? error.message : "Unknown error occurred")
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [timeframe, country])

  const historicalData = data.filter((d) => !d.isProjection)
  const projectionData = data.filter((d) => d.isProjection)
  const currentValue = historicalData.length > 0 ? historicalData[historicalData.length - 1].value : 0
  const previousValue = historicalData.length > 1 ? historicalData[historicalData.length - 2].value : 0
  const yearAgoValue = historicalData.length > 12 ? historicalData[historicalData.length - 12].value : 0

  const recentChange = previousValue !== 0 ? ((currentValue - previousValue) / previousValue) * 100 : 0
  const yearChange = yearAgoValue !== 0 ? ((currentValue - yearAgoValue) / yearAgoValue) * 100 : 0
  const average =
    historicalData.length > 0 ? historicalData.reduce((sum, d) => sum + d.value, 0) / historicalData.length : 0

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length > 0) {
      const data = payload[0].payload
      const value = payload[0].value
      const isProjection = payload[0].dataKey === "projection"

      return (
        <div className="rounded-lg border bg-background p-3 shadow-lg text-sm">
          <p className="font-bold mb-2">
            {new Date(data.date).toLocaleDateString("en-US", { year: "numeric", month: "long" })}
          </p>
          <p className={isProjection ? "text-green-400" : "text-blue-400"}>
            <span className="text-muted-foreground">Unemployment Rate:</span> {value.toFixed(2)}%
          </p>
          {isProjection && <p className="text-xs text-muted-foreground mt-1">Projected</p>}
        </div>
      )
    }
    return null
  }

  const renderChart = () => {
    if (!chartData || chartData.length === 0) {
      return (
        <div className="flex h-full items-center justify-center">
          <p className="text-muted-foreground">No chart data available</p>
        </div>
      )
    }

    if (chartType === "line") {
      return (
        <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
          <XAxis
            dataKey="date"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            tickFormatter={(value) => new Date(value).getFullYear().toString()}
            minTickGap={80}
          />
          <YAxis
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            tickFormatter={(value) => `${typeof value === "number" ? value.toFixed(1) : value}%`}
            domain={["auto", "auto"]}
          />
          <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
          <Legend />
          <Line
            type="monotone"
            dataKey="historical"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={false}
            name="Historical"
            connectNulls={false}
          />
          <Line
            type="monotone"
            dataKey="projection"
            stroke="#22c55e"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={false}
            name="Projection"
            connectNulls={false}
          />
        </LineChart>
      )
    }

    const scatterData = [
      ...historicalData.map((point) => ({
        x: point.timestamp,
        y: point.value,
        date: point.date,
        type: "historical",
      })),
      ...projectionData.map((point) => ({
        x: point.timestamp,
        y: point.value,
        date: point.date,
        type: "projection",
      })),
    ]

    return (
      <ScatterChart data={scatterData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
        <XAxis
          type="number"
          dataKey="x"
          domain={["dataMin", "dataMax"]}
          tickFormatter={(unixTime) => new Date(unixTime).getFullYear().toString()}
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          minTickGap={80}
        />
        <YAxis
          type="number"
          dataKey="y"
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          tickFormatter={(value) => `${typeof value === "number" ? value.toFixed(1) : value}%`}
          domain={["auto", "auto"]}
        />
        <Tooltip
          content={({ active, payload }) => {
            if (active && payload && payload.length > 0) {
              const data = payload[0].payload
              const isProjection = data.type === "projection"
              return (
                <div className="rounded-lg border bg-background p-3 shadow-lg text-sm">
                  <p className="font-bold mb-2">
                    {new Date(data.date).toLocaleDateString("en-US", { year: "numeric", month: "long" })}
                  </p>
                  <p className={isProjection ? "text-green-400" : "text-blue-400"}>
                    <span className="text-muted-foreground">Unemployment Rate:</span> {data.y.toFixed(2)}%
                  </p>
                  {isProjection && <p className="text-xs text-muted-foreground mt-1">Projected</p>}
                </div>
              )
            }
            return null
          }}
          cursor={{ strokeDasharray: "3 3" }}
          isAnimationActive={false}
        />
        <Legend />
        <Scatter
          name="Historical"
          data={scatterData.filter((d) => d.type === "historical")}
          fill="#3b82f6"
          shape="circle"
        />
        <Scatter
          name="Projection"
          data={scatterData.filter((d) => d.type === "projection")}
          fill="#22c55e"
          shape="circle"
        />
      </ScatterChart>
    )
  }

  return (
    <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Unemployment Rate</h2>
        <p className="mt-2 text-lg leading-8 text-gray-400">
          The unemployment rate represents the number of unemployed as a percentage of the labor force
        </p>
      </div>

      <div className="flex justify-center gap-4 items-center">
        <div className="flex justify-center gap-2">
          {[10, 5, 3, 2, 1].map((years) => (
            <Button
              key={years}
              variant="ghost"
              onClick={() => setTimeframe(years)}
              size="sm"
              className={cn("text-xs", timeframe === years ? "bg-muted text-foreground" : "")}
            >
              {years}Y
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-muted p-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setChartType("dots")}
            className={cn("text-xs", chartType === "dots" ? "bg-background text-foreground" : "")}
          >
            Dots
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setChartType("line")}
            className={cn("text-xs", chartType === "line" ? "bg-background text-foreground" : "")}
          >
            Line
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentValue.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Latest reading</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Change</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${recentChange >= 0 ? "text-red-500" : "text-green-500"}`}>
              {recentChange >= 0 ? "+" : ""}
              {recentChange.toFixed(2)}%
            </div>
            <p className="text-xs text-muted-foreground">Period over period</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Year Change</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${yearChange >= 0 ? "text-red-500" : "text-green-500"}`}>
              {yearChange >= 0 ? "+" : ""}
              {yearChange.toFixed(2)}%
            </div>
            <p className="text-xs text-muted-foreground">Year over year</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Period Average</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{average.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">{timeframe} year average</p>
          </CardContent>
        </Card>
      </div>

      <div className="h-[500px] w-full">
        <Card className="h-full p-4">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-muted-foreground">Loading Chart Data...</p>
            </div>
          ) : error ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <p className="text-red-400 mb-2">Error loading chart data</p>
                <p className="text-sm text-muted-foreground">{error}</p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {renderChart()}
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </main>
  )
}
