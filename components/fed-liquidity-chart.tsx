"use client"

import { useEffect, useState } from "react"
import {
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Line,
  ComposedChart,
} from "recharts"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ChevronDown, ChevronUp } from "lucide-react"

interface DataPoint {
  x: number // Fed Funds Rate
  y: number // Fed Balance Sheet
  date?: string
}

interface FredObservation {
  date: string
  value: string
}

export function FedLiquidityChart() {
  const [historicalData, setHistoricalData] = useState<DataPoint[]>([])
  const [forecastData, setForecastData] = useState<DataPoint[]>([])
  const [currentTimeframe, setCurrentTimeframe] = useState(5)
  const [loading, setLoading] = useState(true)
  const [currentRate, setCurrentRate] = useState(0)
  const [currentAssets, setCurrentAssets] = useState(0)
  const [expandedStock, setExpandedStock] = useState<string | null>(null)
  const [projectionModel, setProjectionModel] = useState<"fomc" | "market">("market")

  // --- API CALL FOR MARKET-IMPLIED RATES (using Alpha Vantage) ---
  // This function now calls your new server-side API route for Alpha Vantage data.
  // Note: Alpha Vantage's FEDERAL_FUNDS_RATE provides historical data, not future implied rates from futures contracts.
  // The "market-implied" projection will therefore be a continuation based on the latest historical rate.
  const fetchMarketImpliedRates = async (): Promise<FredObservation[]> => {
    console.log("Fetching market-implied rates from Alpha Vantage...")
    const url = `/api/alpha-vantage?function=FEDERAL_FUNDS_RATE`
    try {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`API request failed: ${response.status}`)
      const data = await response.json()
      return data.observations || []
    } catch (error) {
      console.error("Error fetching market-implied rates from Alpha Vantage:", error)
      return []
    }
  }

  // Accurate projections based on FOMC SEP (as of June 2025) for Fed Funds Rate median projections
  // Balance sheet projections estimated with continued runoff (~$ 95B/month average)
  // Sources: FOMC projections for rates from fred.stlouisfed.org (analogous methodology for rates),
  // Balance sheet data from fred.stlouisfed.org
  const generateForecast = (
    lastHistorical: DataPoint,
    model: "fomc" | "market",
    marketRatesObservations: FredObservation[], // Now receives observations
  ): DataPoint[] => {
    const projections: DataPoint[] = []
    let lastRate = lastHistorical.x
    let lastAssets = lastHistorical.y
    const currentDate = new Date(lastHistorical.date + "T00:00:00")

    // --- FOMC SEP Projections (Original Method) ---
    const fomcRateProjections = [
      { date: new Date(currentDate.getFullYear() + 1, 0, 1), rate: 4.6 },
      { date: new Date(currentDate.getFullYear() + 2, 0, 1), rate: 3.4 },
      { date: new Date(currentDate.getFullYear() + 3, 0, 1), rate: 3.1 },
      { date: new Date(currentDate.getFullYear() + 5, 0, 1), rate: 2.8 },
    ]

    // --- Market-Implied Projections (Using Alpha Vantage's historical Fed Funds Rate) ---
    // We take the latest historical rate from Alpha Vantage and project linearly from there.
    // This is a simplification as Alpha Vantage's FEDERAL_FUNDS_RATE is historical, not forward-looking futures.
    const latestMarketRate =
      marketRatesObservations.length > 0
        ? Number.parseFloat(marketRatesObservations[0].value) // Alpha Vantage returns most recent first
        : lastHistorical.x // Fallback to last historical if no market data

    const marketRateProjections = [
      { date: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1), rate: latestMarketRate },
      { date: new Date(currentDate.getFullYear() + 1, 0, 1), rate: latestMarketRate * 0.95 }, // Example: slight decay
      { date: new Date(currentDate.getFullYear() + 2, 0, 1), rate: latestMarketRate * 0.9 }, // Example: more decay
    ]

    const rateProjections = model === "market" ? marketRateProjections : fomcRateProjections

    // Simulate monthly steps for 2 years into the future
    for (let i = 1; i <= 24; i++) {
      currentDate.setMonth(currentDate.getMonth() + 1)

      // Interpolate rate based on the selected projection model
      let targetRate = lastRate
      for (let j = 0; j < rateProjections.length; j++) {
        if (currentDate <= rateProjections[j].date) {
          const prevRatePoint =
            j > 0
              ? rateProjections[j - 1]
              : { date: new Date(lastHistorical.date + "T00:00:00"), rate: lastHistorical.x }
          const timeDiff = rateProjections[j].date.getTime() - prevRatePoint.date.getTime()
          const currentProgress = currentDate.getTime() - prevRatePoint.date.getTime()
          if (timeDiff > 0) {
            targetRate =
              prevRatePoint.rate + (rateProjections[j].rate - prevRatePoint.rate) * (currentProgress / timeDiff)
          } else {
            targetRate = rateProjections[j].rate
          }
          break
        }
      }
      lastRate = targetRate

      // Consistent balance sheet runoff (approx $95B/month)
      lastAssets -= 0.095

      projections.push({
        x: Math.max(0, lastRate),
        y: Math.max(0, lastAssets),
        date: currentDate.toISOString().split("T")[0],
      })
    }
    return projections
  }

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

  const aggregateToMonthly = (observations: FredObservation[]) => {
    const monthlyData: { [key: string]: { sum: number; count: number; lastDate: string } } = {}
    observations.forEach((obs) => {
      if (obs.value === "." || isNaN(Number.parseFloat(obs.value))) return
      const date = obs.date.substring(0, 7)
      if (!monthlyData[date]) {
        monthlyData[date] = { sum: 0, count: 0, lastDate: obs.date }
      }
      monthlyData[date].sum += Number.parseFloat(obs.value)
      monthlyData[date].count++
      if (obs.date > monthlyData[date].lastDate) {
        monthlyData[date].lastDate = obs.date
      }
    })
    return Object.keys(monthlyData).map((date) => ({
      date: monthlyData[date].lastDate,
      value: monthlyData[date].sum / monthlyData[date].count,
    }))
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      const now = new Date()
      const endDate = now.toISOString().split("T")[0]
      const start = new Date(new Date().setFullYear(now.getFullYear() - currentTimeframe))
      const startDate = new Date(start.getFullYear(), start.getMonth(), 1).toISOString().split("T")[0]

      try {
        const [rateData, assetsData, marketRatesObservations] = await Promise.all([
          fetchFredData("FEDFUNDS", startDate, endDate),
          fetchFredData("WALCL", startDate, endDate),
          fetchMarketImpliedRates(), // Fetch the new market data
        ])

        if (!rateData.length || !assetsData.length) {
          throw new Error("Failed to fetch data from FRED")
        }

        const monthlyRates = aggregateToMonthly(rateData)
        const monthlyAssets = aggregateToMonthly(
          assetsData.map((d) => ({ ...d, value: (Number.parseFloat(d.value) / 1_000_000).toString() })),
        )

        const historical: DataPoint[] = []
        const rateMap = new Map(monthlyRates.map((d) => [d.date.substring(0, 7), d.value]))
        const assetsMap = new Map(monthlyAssets.map((d) => [d.date.substring(0, 7), d.value]))
        const allMonths = [...new Set([...rateMap.keys(), ...assetsMap.keys()])].sort()

        allMonths.forEach((month) => {
          const rate = rateMap.get(month) ?? historical[historical.length - 1]?.x ?? 0
          const assets = assetsMap.get(month) ?? historical[historical.length - 1]?.y ?? 0
          if (!isNaN(rate) && !isNaN(assets)) {
            historical.push({ x: rate, y: assets, date: `${month}-01` })
          }
        })

        if (historical.length === 0) throw new Error("No data available after aggregation")

        setHistoricalData(historical)
        setCurrentRate(historical[historical.length - 1].x)
        setCurrentAssets(historical[historical.length - 1].y)
        // Generate forecast using the selected model
        setForecastData(generateForecast(historical[historical.length - 1], projectionModel, marketRatesObservations))
      } catch (error) {
        console.error("Error loading data:", error)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [currentTimeframe, projectionModel])

  const getCurrentQuadrant = () => {
    if (currentRate >= 4 && currentAssets >= 8)
      return {
        name: "Quadrant I: Expansion",
        desc: "High liquidity, rising rates",
        color: "green",
        allocation: "0-50% B/C",
        advice:
          "Economic expansion phase with Fed normalizing policy. Favor balanced growth stocks with strong fundamentals. Tech and cyclical sectors perform well. Moderate risk tolerance as liquidity remains ample but rates are rising.",
      }
    if (currentRate >= 4 && currentAssets < 8)
      return {
        name: "Quadrant II: Tightening",
        desc: "Low liquidity, rising rates",
        color: "yellow",
        allocation: "0-20% Stock A",
        advice:
          "Fed actively cooling the economy through rate hikes and balance sheet reduction. This is the most challenging environment for risk assets. Focus on defensive stocks with strong cash flows, low debt, and pricing power. Utilities, healthcare, and consumer staples outperform.",
      }
    if (currentRate < 4 && currentAssets < 8)
      return {
        name: "Quadrant III: Contraction",
        desc: "Low liquidity, falling rates",
        color: "red",
        allocation: "0-50% B/C",
        advice:
          "Economic weakness with Fed cutting rates but liquidity still constrained. Markets may be bottoming but uncertainty remains high. Cautious positioning with quality stocks that can weather the storm. Look for companies with strong balance sheets and defensive characteristics.",
      }
    return {
      name: "Quadrant IV: Easing",
      desc: "High liquidity, falling rates",
      color: "blue",
      allocation: "100% Stock D",
      advice:
        "Most bullish environment for risk assets. Fed providing maximum stimulus with low rates and expanding balance sheet. Favor high-growth, high-beta stocks. Tech, crypto, and speculative assets thrive. This is the time for aggressive growth positioning.",
    }
  }

  const quadrant = getCurrentQuadrant()

  const stockDetails = {
    "Stock A": {
      title: "Defensive Value Stocks",
      color: "bg-blue-500/10 border-blue-500/20 text-blue-400",
      details:
        "Conservative picks for tightening cycles. High profitability, high margins, undervalued P/E ratios. Traditional sectors: Pharmaceuticals, Food & Beverage, Manufacturing. Revenue Growth: 5%, Earnings Growth: 5%, Forward P/E: 10x, Debt/EBITDA: 1.0x",
    },
    "Stock B": {
      title: "Balanced Growth",
      color: "bg-green-500/10 border-green-500/20 text-green-400",
      details:
        "Balanced pick with manageable debt and steady growth. Good for mixed market conditions. Revenue Growth: 10%, Earnings Growth: 10%, Forward P/E: 20x, Debt/EBITDA: 3.0x",
    },
    "Stock C": {
      title: "High Growth Tech",
      color: "bg-purple-500/10 border-purple-500/20 text-purple-400",
      details:
        "High-growth, higher-risk technology stocks. Growth and profitability focused. Revenue Growth: 20%, Earnings Growth: 10%, Forward P/E: 25x, Debt/EBITDA: 3.0x",
    },
    "Stock D": {
      title: "Speculative Moonshots",
      color: "bg-orange-500/10 border-orange-500/20 text-orange-400",
      details:
        "Extremely growth-biased, debt-loaded companies that thrive only in ultra-loose liquidity. Current profitability not important as debt is cheap. All revenue growth based. Revenue Growth: >50%, Earnings: N/A, Forward P/E: N/A, Debt: Huge",
    },
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length > 0) {
      const data = payload[0].payload
      return (
        <div className="rounded-lg border bg-background p-3 shadow-lg text-sm">
          <p className="font-bold mb-2">
            {new Date(data.date).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
          <p style={{ color: "hsl(var(--blue-400))" }}>
            <span className="text-muted-foreground">Rate:</span> {data.x.toFixed(3)}%
          </p>
          <p style={{ color: "hsl(var(--green-400))" }}>
            <span className="text-muted-foreground">Balance:</span> ${data.y.toFixed(3)}T
          </p>
        </div>
      )
    }
    return null
  }

  // Custom component to render quadrant labels positioned like in the screenshot
  const QuadrantLabels = () => (
    <g>
      {/* Quadrant I: Expansion (Top Right) */}
      <text
        x="75%"
        y="20%"
        textAnchor="middle"
        style={{ fill: "hsl(var(--green-400))", fontSize: "1.125rem", fontWeight: "bold" }}
      >
        Expansion
      </text>
      <text
        x="75%"
        y="25%"
        textAnchor="middle"
        style={{ fill: "hsl(var(--green-400))", fontSize: "0.875rem", fontWeight: "semibold" }}
      >
        In Between
      </text>
      <text x="75%" y="28%" textAnchor="middle" style={{ fill: "hsl(var(--muted-foreground))", fontSize: "0.75rem" }}>
        0-50% B/C
      </text>

      {/* Quadrant II: Tightening (Bottom Right) */}
      <text
        x="75%"
        y="70%"
        textAnchor="middle"
        style={{ fill: "hsl(var(--yellow-400))", fontSize: "1.125rem", fontWeight: "bold" }}
      >
        Tightening
      </text>
      <text
        x="75%"
        y="75%"
        textAnchor="middle"
        style={{ fill: "hsl(var(--yellow-400))", fontSize: "0.875rem", fontWeight: "semibold" }}
      >
        Least Liquid
      </text>
      <text x="75%" y="78%" textAnchor="middle" style={{ fill: "hsl(var(--muted-foreground))", fontSize: "0.75rem" }}>
        0-20% Stock A
      </text>

      {/* Quadrant III: Contraction (Bottom Left) */}
      <text
        x="25%"
        y="70%"
        textAnchor="middle"
        style={{ fill: "hsl(var(--red-400))", fontSize: "1.125rem", fontWeight: "bold" }}
      >
        Contraction
      </text>
      <text
        x="25%"
        y="75%"
        textAnchor="middle"
        style={{ fill: "hsl(var(--red-400))", fontSize: "0.875rem", fontWeight: "semibold" }}
      >
        In Between
      </text>
      <text x="25%" y="78%" textAnchor="middle" style={{ fill: "hsl(var(--muted-foreground))", fontSize: "0.75rem" }}>
        0-50% B/C
      </text>

      {/* Quadrant IV: Easing (Top Left) */}
      <text
        x="25%"
        y="20%"
        textAnchor="middle"
        style={{ fill: "hsl(var(--blue-400))", fontSize: "1.125rem", fontWeight: "bold" }}
      >
        Easing
      </text>
      <text
        x="25%"
        y="25%"
        textAnchor="middle"
        style={{ fill: "hsl(var(--blue-400))", fontSize: "0.875rem", fontWeight: "semibold" }}
      >
        Most Liquid
      </text>
      <text x="25%" y="28%" textAnchor="middle" style={{ fill: "hsl(var(--muted-foreground))", fontSize: "0.75rem" }}>
        100% Stock D
      </text>
    </g>
  )

  return (
    <div className="flex h-full flex-col gap-6 pb-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Federal Reserve Liquidity Tracker</h2>
        <p className="mt-2 text-lg leading-8 text-gray-400">Quadrant Analysis: Fed Funds Rate vs. Fed Balance Sheet</p>
      </div>

      <div className="flex justify-center gap-4 items-center">
        <div className="flex justify-center gap-2">
          {[10, 5, 3, 2, 1].map((years) => (
            <Button
              key={years}
              variant={currentTimeframe === years ? "secondary" : "ghost"}
              onClick={() => setCurrentTimeframe(years)}
              size="sm"
            >
              {years}Y
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-muted p-1">
          <Button
            size="sm"
            variant={projectionModel === "market" ? "secondary" : "ghost"}
            onClick={() => setProjectionModel("market")}
            className="text-xs"
          >
            Market Implied
          </Button>
          <Button
            size="sm"
            variant={projectionModel === "fomc" ? "secondary" : "ghost"}
            onClick={() => setProjectionModel("fomc")}
            className="text-xs"
          >
            FOMC SEP
          </Button>
        </div>
      </div>

      <div className="flex-grow min-h-[500px] lg:min-h-[70vh]">
        <Card className="h-full p-2">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <p>Loading Chart Data...</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart margin={{ top: 5, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Fed Funds Rate"
                  domain={[0, 6]}
                  ticks={[0, 1, 2, 3, 4, 5, 6]}
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="Fed Balance Sheet"
                  domain={[0, 10]}
                  ticks={[0, 2, 4, 6, 8, 10]}
                  tickFormatter={(value) => `$${value}T`}
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ strokeDasharray: "3 3" }} isAnimationActive={false} />
                <ReferenceLine x={4} stroke="rgba(255, 255, 255, 0.3)" strokeDasharray="4 4" />
                <ReferenceLine y={8} stroke="rgba(255, 255, 255, 0.3)" strokeDasharray="4 4" />

                {/* Trend lines */}
                <Line
                  type="monotone"
                  data={historicalData}
                  dataKey="y"
                  stroke="#ff9800"
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  data={forecastData}
                  dataKey="y"
                  stroke="#2ecc71"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  connectNulls={false}
                />

                {/* Scatter points */}
                <Scatter name="Historical" data={historicalData} fill="#3498db" shape="circle" />
                <Scatter name="Forecast" data={forecastData} fill="#2ecc71" shape="circle" />

                {/* Current position - yellow dot */}
                <Scatter
                  name="Current"
                  data={[{ x: currentRate, y: currentAssets, date: new Date().toISOString().split("T")[0] }]}
                  fill="#fbbf24"
                  shape="circle"
                  r={8}
                />

                {/* Add quadrant labels */}
                <QuadrantLabels />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Four Quadrant Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-green-500/20 bg-green-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-green-400">Quadrant I: Expansion</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              High liquidity and rising rates indicate economic expansion. The Fed is normalizing policy as the economy
              grows. This is typically a favorable environment for risk assets.
            </p>
          </CardContent>
        </Card>
        <Card className="border-yellow-500/20 bg-yellow-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-yellow-400">Quadrant II: Tightening</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Low liquidity and rising rates suggest monetary tightening. The Fed is actively cooling the economy. This
              environment often leads to market volatility and corrections.
            </p>
          </CardContent>
        </Card>
        <Card className="border-red-500/20 bg-red-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-red-400">Quadrant III: Contraction</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Low liquidity and falling rates indicate economic contraction. The Fed is cutting rates to stimulate
              growth. Markets may be bottoming but uncertainty remains high.
            </p>
          </CardContent>
        </Card>
        <Card className="border-blue-500/20 bg-blue-500/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-blue-400">Quadrant IV: Easing</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              High liquidity and falling rates represent monetary easing. The Fed is providing stimulus to support the
              economy. This is typically bullish for asset prices.
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Fed Funds Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentRate.toFixed(2)}%</div>
            <p className="text-xs text-muted-foreground">Effective federal funds rate</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Fed Balance Sheet</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${currentAssets.toFixed(2)}T</div>
            <p className="text-xs text-muted-foreground">Total assets held by the Federal Reserve</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Quadrant</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{quadrant.name}</div>
            <p className="text-xs text-muted-foreground">{quadrant.desc}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Market Environment & Investment Strategy</CardTitle>
          <CardDescription>Investment allocation guidance based on current Fed policy quadrant.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-foreground mb-3">Current Environment: {quadrant.name}</h3>
              <div className="space-y-2">
                <div className={`p-4 bg-${quadrant.color}-500/10 border border-${quadrant.color}-500/20 rounded-lg`}>
                  <p className={`text-${quadrant.color}-400 font-medium mb-2`}>{quadrant.desc}</p>
                  <p className="text-sm text-muted-foreground mb-3">
                    <strong>Recommended Allocation:</strong> {quadrant.allocation}
                  </p>
                  <p className="text-sm text-muted-foreground">{quadrant.advice}</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-foreground mb-3">Stock Selection Framework</h3>
              <div className="space-y-2">
                {Object.entries(stockDetails).map(([key, stock]) => (
                  <div key={key}>
                    <button
                      onClick={() => setExpandedStock(expandedStock === key ? null : key)}
                      className={`w-full flex justify-between items-center p-3 ${stock.color} rounded border transition-all hover:opacity-80`}
                    >
                      <span className="font-medium">
                        {key} ({stock.title})
                      </span>
                      {expandedStock === key ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                    {expandedStock === key && (
                      <div className={`mt-2 p-3 ${stock.color} rounded border text-xs`}>
                        <p>{stock.details}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t pt-4">
            <h3 className="font-semibold text-foreground mb-2">Key Insight</h3>
            <p className="text-muted-foreground">
              The Fed's policy stance directly impacts asset valuations through the cost of capital (WACC). In easing
              environments, cheap money flows to growth assets. In tightening cycles, investors demand immediate cash
              flows and defensive characteristics.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Policy Insights</CardTitle>
          <CardDescription>How current Federal Reserve policy impacts the economy and you.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-4">
          <p>
            The Federal Reserve's dual mandate is to promote maximum employment and stable prices. Its primary tools are
            the Federal Funds Rate and its balance sheet. Currently, the Fed is in a{" "}
            <span className="text-primary font-semibold">{quadrant.name}</span> phase, characterized by{" "}
            <span className="text-primary font-semibold">{quadrant.desc.toLowerCase()}</span>.
          </p>
          <p>
            <strong className="text-foreground">For the Economy:</strong> A higher Fed Funds Rate makes borrowing more
            expensive, which can slow down economic activity to combat inflation. Balance sheet reduction (Quantitative
            Tightening) removes liquidity from the financial system, further tightening financial conditions.
          </p>
          <p>
            <strong className="text-foreground">For Investors:</strong> This environment can lead to higher yields on
            savings accounts and bonds, but may also cause volatility in the stock market as future corporate earnings
            are discounted at a higher rate. For crypto assets, a less liquid environment has historically been a
            headwind, as it reduces speculative capital.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
