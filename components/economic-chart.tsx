"use client"

import { useEffect, useState } from "react"
import {
  Scatter,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  ScatterChart,
  Legend,
} from "recharts"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import * as ss from "simple-statistics" // Import simple-statistics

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

interface EconomicChartProps {
  series: string
  title: string
  unit: string
  description: string
}

export function EconomicChart({ series, title, unit, description }: EconomicChartProps) {
  const [data, setData] = useState<DataPoint[]>([])
  const [chartData, setChartData] = useState<ChartDataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [chartType, setChartType] = useState<"dots" | "line">("dots")
  const [timeframe, setTimeframe] = useState(5)

  const fetchFredData = async (series: string, startDate: string, endDate: string): Promise<FredObservation[]> => {
    const url = `/api/fred?series=${series}&start=${startDate}&end=${endDate}`
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`API request failed: ${response.status}`)
      const data = await response.json()
      return data.observations || []
    } catch (error) {
      console.error("Error fetching FRED data:", error)
      return []
    }
  }

  const generateProjections = (historicalData: DataPoint[]): DataPoint[] => {
    if (historicalData.length < 2) return []

    const projections: DataPoint[] = []
    const lastPoint = historicalData[historicalData.length - 1]
    const lastDate = new Date(lastPoint.date)

    // Use the last 12 months of historical data for linear regression, or fewer if not available
    const regressionWindow = Math.min(12, historicalData.length)
    const recentHistorical = historicalData.slice(-regressionWindow)

    if (recentHistorical.length < 2) {
      // Not enough data for regression, fall back to simple last point extension or no projection
      if (recentHistorical.length === 1) {
        // If only one point, project it flat
        for (let i = 1; i <= 24; i++) {
          const projectionDate = new Date(lastDate)
          projectionDate.setMonth(projectionDate.getMonth() + i)
          projections.push({
            date: projectionDate.toISOString().split("T")[0],
            value: recentHistorical[0].value,
            timestamp: projectionDate.getTime(),
            isProjection: true,
          })
        }
      }
      return projections
    }

    // Prepare data for simple-statistics linear regression
    // simple-statistics expects an array of [x, y] pairs
    const regressionData = recentHistorical.map((point, index) => [index, point.value])

    // Calculate linear regression using simple-statistics
    const regression = ss.linearRegression(regressionData)
    const predict = ss.linearRegressionLine(regression)

    // Project forward for 60 months (5 years)
    for (let i = 1; i <= 60; i++) {
      const projectionDate = new Date(lastDate)
      projectionDate.setMonth(projectionDate.getMonth() + i)

      // The 'x' value for prediction continues from the last index of recentHistorical
      const xValueForPrediction = regressionWindow - 1 + i
      const projectedValue = predict(xValueForPrediction)

      // Add some random noise for a more natural look, but keep it within reasonable bounds
      const noise = (Math.random() - 0.5) * Math.abs(projectedValue) * 0.02
      projections.push({
        date: projectionDate.toISOString().split("T")[0],
        value: Math.max(0, projectedValue + noise), // Ensure value doesn't go below zero
        timestamp: projectionDate.getTime(),
        isProjection: true,
      })
    }

    return projections
  }

  const prepareChartData = (historicalData: DataPoint[], projectionData: DataPoint[]): ChartDataPoint[] => {
    const chartPoints: ChartDataPoint[] = []

    // Add all historical data points
    historicalData.forEach((point) => {
      chartPoints.push({
        date: point.date,
        timestamp: point.timestamp,
        historical: point.value,
        projection: undefined,
      })
    })

    // Add the connecting point (last historical point as first projection point)
    if (historicalData.length > 0) {
      const lastHistorical = historicalData[historicalData.length - 1]
      chartPoints.push({
        date: lastHistorical.date,
        timestamp: lastHistorical.timestamp,
        historical: undefined,
        projection: lastHistorical.value,
      })
    }

    // Add all projection data points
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
      const now = new Date()
      const endDate = now.toISOString().split("T")[0]
      const start = new Date(new Date().setFullYear(now.getFullYear() - timeframe))
      const startDate = start.toISOString().split("T")[0]

      try {
        const observations = await fetchFredData(series, startDate, endDate)

        const historicalData: DataPoint[] = observations
          .filter((obs) => obs.value !== "." && !isNaN(Number.parseFloat(obs.value)))
          .map((obs) => ({
            date: obs.date,
            value: Number.parseFloat(obs.value),
            timestamp: new Date(obs.date).getTime(),
            isProjection: false,
          }))
          .sort((a, b) => a.timestamp - b.timestamp)

        const projections = generateProjections(historicalData)
        const allData = [...historicalData, ...projections]
        const preparedChartData = prepareChartData(historicalData, projections)

        setData(allData)
        setChartData(preparedChartData)
      } catch (error) {
        console.error("Error loading data:", error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [series, timeframe])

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
            <span className="text-muted-foreground">{title}:</span> {value.toFixed(2)} {unit}
          </p>
          {isProjection && <p className="text-xs text-muted-foreground mt-1">Projected</p>}
        </div>
      )
    }
    return null
  }

  const renderChart = () => {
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
            tickFormatter={(value) => `${typeof value === "number" ? value.toFixed(1) : value}`}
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
    return (
      <ScatterChart margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
        <XAxis
          type="number"
          dataKey="timestamp"
          domain={["dataMin", "dataMax"]}
          tickFormatter={(unixTime) => new Date(unixTime).getFullYear().toString()}
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          minTickGap={80}
        />
        <YAxis
          type="number"
          dataKey="value"
          tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
          tickFormatter={(value) => `${typeof value === "number" ? value.toFixed(1) : value}`}
          domain={["auto", "auto"]}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: "3 3" }} isAnimationActive={false} />
        <Legend />
        <Scatter name="Historical" data={historicalData} fill="#3b82f6" shape="circle" />
        <Scatter name="Projection" data={projectionData} fill="#22c55e" shape="circle" />
      </ScatterChart>
    )
  }

  return (
    <div className="flex h-full flex-col gap-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h2>
        <p className="mt-2 text-lg leading-8 text-gray-400">{description}</p>
      </div>

      <div className="flex justify-center gap-4 items-center">
        <div className="flex justify-center gap-2">
          {[10, 5, 3, 2, 1].map((years) => (
            <Button
              key={years}
              variant={timeframe === years ? "secondary" : "ghost"}
              onClick={() => setTimeframe(years)}
              size="sm"
            >
              {years}Y
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-muted p-1">
          <Button
            size="sm"
            variant={chartType === "dots" ? "secondary" : "ghost"}
            onClick={() => setChartType("dots")}
            className="text-xs"
          >
            Dots
          </Button>
          <Button
            size="sm"
            variant={chartType === "line" ? "secondary" : "ghost"}
            onClick={() => setChartType("line")}
            className="text-xs"
          >
            Line
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {currentValue.toFixed(2)} {unit}
            </div>
            <p className="text-xs text-muted-foreground">Latest reading</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Change</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${recentChange >= 0 ? "text-green-500" : "text-red-500"}`}>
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
            <div className={`text-2xl font-bold ${yearChange >= 0 ? "text-green-500" : "text-red-500"}`}>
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
            <div className="text-2xl font-bold">
              {average.toFixed(2)} {unit}
            </div>
            <p className="text-xs text-muted-foreground">{timeframe} year average</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex-grow min-h-[500px]">
        <Card className="h-full p-2">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <p>Loading Chart Data...</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              {renderChart()}
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </div>
  )
}
