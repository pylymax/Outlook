"use client"

import { useEffect, useState } from "react"
import {
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Label,
  ReferenceDot,
  Line,
} from "recharts"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ChevronDown, ChevronUp } from "lucide-react"
import { cn } from "@/lib/utils" // Import cn for conditional class names

interface DataPoint {
  x: number // Fed Funds Rate
  y: number // Fed Balance Sheet
  date?: string
  timestamp?: number // Added timestamp for easier date calculations
}

interface FredObservation {
  date: string
  value: string
}

interface FedLiquidityChartProps {
  country: "us" | "ca" // New prop for country
}

// Mapping of generic series names to FRED series IDs for US and Canada
const LIQUIDITY_FRED_SERIES_MAP: Record<string, { us: string; ca: string }> = {
  FEDFUNDS: { us: "FEDFUNDS", ca: "IRSTCI01CAM156N" }, // US Fed Funds Rate vs. CA Policy Interest Rate
  BALANCE_SHEET: { us: "WALCL", ca: "BOGMBASE" }, // US Fed Balance Sheet vs. Monetary Base (closest proxy for Canada)
}

export function FedLiquidityChart({ country }: FedLiquidityChartProps) {
  const [historicalData, setHistoricalData] = useState<DataPoint[]>([])
  const [forecastData, setForecastData] = useState<DataPoint[]>([])
  const [currentTimeframe, setCurrentTimeframe] = useState(5)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentRate, setCurrentRate] = useState(0)
  const [currentAssets, setCurrentAssets] = useState(0)
  const [expandedStock, setExpandedStock] = useState<string | null>(null)
  const [projectionModel, setProjectionModel] = useState<"fomc" | "market">("market")
  const [pinnedPoint, setPinnedPoint] = useState<DataPoint | null>(null)

  // --- API CALL FOR MARKET-IMPLIED RATES (using Alpha Vantage) ---
  const fetchMarketImpliedRates = async (): Promise<FredObservation[]> => {
    // For Canada, we'll use the latest historical rate as the "market-implied" basis
    if (country === "ca") {
      const now = new Date()
      const endDate = now.toISOString().split("T")[0]
      const startDate = new Date(now.getFullYear() - 1, now.getMonth(), 1).toISOString().split("T")[0]
      const url = `/api/fred?series=${LIQUIDITY_FRED_SERIES_MAP.FEDFUNDS.ca}&start=${startDate}&end=${endDate}`
      try {
        const response = await fetch(url)
        if (!response.ok) throw new Error(`API request failed: ${response.status}`)
        const data = await response.json()
        return data.observations && data.observations.length > 0
          ? [data.observations[data.observations.length - 1]]
          : []
      } catch (error) {
        console.error("Error fetching Canadian market-implied rates from FRED:", error)
        return []
      }
    } else {
      // Original Alpha Vantage call for US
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
  }

  const generateForecast = (
    lastHistorical: DataPoint,
    model: "fomc" | "market",
    marketRatesObservations: FredObservation[],
    currentCountry: "us" | "ca",
  ): DataPoint[] => {
    const projections: DataPoint[] = []
    let lastRate = lastHistorical.x
    let lastAssets = lastHistorical.y
    const currentDate = new Date(lastHistorical.date + "T00:00:00")

    // --- FOMC SEP Projections (Original Method for US) ---
    const usFomcRateProjections = [
      { date: new Date(currentDate.getFullYear() + 1, 0, 1), rate: 4.6 },
      { date: new Date(currentDate.getFullYear() + 2, 0, 1), rate: 3.4 },
      { date: new Date(currentDate.getFullYear() + 3, 0, 1), rate: 3.1 },
      { date: new Date(currentDate.getFullYear() + 5, 0, 1), rate: 2.8 },
    ]

    // Simplified Canadian "FOMC SEP" equivalent: just a slight decay from current rate
    const caFomcRateProjections = [
      { date: new Date(currentDate.getFullYear() + 1, 0, 1), rate: lastRate * 0.98 },
      { date: new Date(currentDate.getFullYear() + 2, 0, 1), rate: lastRate * 0.95 },
      { date: new Date(currentDate.getFullYear() + 3, 0, 1), rate: lastRate * 0.92 },
      { date: new Date(currentDate.getFullYear() + 5, 0, 1), rate: lastRate * 0.9 },
    ]

    // --- Market-Implied Projections ---
    const latestMarketRate =
      marketRatesObservations.length > 0 ? Number.parseFloat(marketRatesObservations[0].value) : lastHistorical.x

    const marketRateProjections = [
      { date: new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1), rate: latestMarketRate },
      { date: new Date(currentDate.getFullYear() + 1, 0, 1), rate: latestMarketRate * 0.95 },
      { date: new Date(currentDate.getFullYear() + 2, 0, 1), rate: latestMarketRate * 0.9 },
    ]

    const rateProjections =
      model === "market"
        ? marketRateProjections
        : currentCountry === "us"
          ? usFomcRateProjections
          : caFomcRateProjections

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

      // Balance sheet runoff - different scales for US vs CA
      lastAssets -= currentCountry === "us" ? 0.095 : 0.01

      projections.push({
        x: Math.max(0, lastRate),
        y: Math.max(0, lastAssets),
        date: currentDate.toISOString().split("T")[0],
      })
    }
    return projections
  }

  const fetchFredData = async (
    fredSeriesId: string,
    startDate: string,
    endDate: string,
  ): Promise<FredObservation[]> => {
    const url = `/api/fred?series=${fredSeriesId}&start=${startDate}&end=${endDate}`
    const response = await fetch(url)
    if (!response.ok) {
      const errorData = await response.json()
      console.error(`FRED API request failed for series ${fredSeriesId} (URL: ${url}):`, errorData)
      throw new Error(`API request failed: ${response.status} - ${errorData.error || "Unknown error"}`)
    }
    const data = await response.json()
    if (!data.observations || data.observations.length === 0) {
      console.warn(
        `No observations found for FRED series ${fredSeriesId} (URL: ${url}) for period ${startDate} to ${endDate}.`,
      )
      throw new Error(`No data available for series: ${fredSeriesId}`)
    }
    return data.observations || []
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

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length > 0) {
      const data = payload[0].payload
      return (
        <div className="rounded-lg border bg-white p-3 shadow-lg text-sm text-black">
          <div className="flex items-center gap-2 font-bold mb-2">
            {country === "us" ? (
              <img src="/images/us-flag.png" alt="US" className="w-4 h-3 object-cover rounded-sm" />
            ) : (
              <img src="/images/canada-flag.png" alt="Canada" className="w-4 h-3 object-cover rounded-sm" />
            )}
            <span>
              {new Date(data.date).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          </div>
          <p className="text-blue-600">
            <span className="text-gray-600">Rate:</span> {data.x.toFixed(3)}%
          </p>
          <p className="text-green-600">
            <span className="text-gray-600">Balance:</span> ${data.y.toFixed(3)}
            {country === "us" ? "T" : "B"}
          </p>
        </div>
      )
    }
    return null
  }

  const generateFallbackData = (country: string): DataPoint[] => {
    const baseRate = country === "us" ? 4.33 : 3.75
    const baseAssets = country === "us" ? 6.64 : 180
    const data: DataPoint[] = []

    for (let i = 0; i < 24; i++) {
      const date = new Date()
      date.setMonth(date.getMonth() - (23 - i))
      const rate = baseRate + (Math.random() - 0.5) * 2
      const assets = baseAssets + (Math.random() - 0.5) * (country === "us" ? 2 : 20)

      data.push({
        x: Math.max(0, rate),
        y: Math.max(0, assets),
        date: date.toISOString().split("T")[0],
        timestamp: date.getTime(),
      })
    }

    return data
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      setError(null)

      try {
        const now = new Date()
        const endDate = now.toISOString().split("T")[0]
        const start = new Date(new Date().setFullYear(now.getFullYear() - currentTimeframe))
        const startDate = new Date(start.getFullYear(), start.getMonth(), 1).toISOString().split("T")[0]

        // Get country-specific FRED series IDs
        const rateSeriesId = LIQUIDITY_FRED_SERIES_MAP.FEDFUNDS[country]
        const assetsSeriesId = LIQUIDITY_FRED_SERIES_MAP.BALANCE_SHEET[country]

        // Add timeout to prevent infinite loading
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Request timeout")), 30000))

        const dataPromise = Promise.all([
          fetchFredData(rateSeriesId, startDate, endDate),
          fetchFredData(assetsSeriesId, startDate, endDate),
          fetchMarketImpliedRates(),
        ])

        const [rateData, assetsData, marketRatesObservations] = (await Promise.race([
          dataPromise,
          timeoutPromise,
        ])) as any

        if (!rateData?.length || !assetsData?.length) {
          // Provide fallback data if FRED data fails
          console.warn("FRED data unavailable, using fallback data")
          const fallbackData = generateFallbackData(country)
          setHistoricalData(fallbackData)
          setCurrentRate(fallbackData[fallbackData.length - 1].x)
          setCurrentAssets(fallbackData[fallbackData.length - 1].y)
          setForecastData(generateForecast(fallbackData[fallbackData.length - 1], projectionModel, [], country))
          return
        }

        const monthlyRates = aggregateToMonthly(rateData)
        const monthlyAssets = aggregateToMonthly(
          assetsData.map((d) => {
            let scaledValue = Number.parseFloat(d.value)
            if (assetsSeriesId === "WALCL") {
              scaledValue /= 1_000_000
            }
            return { ...d, value: scaledValue.toString() }
          }),
        )

        const historical: DataPoint[] = []
        const rateMap = new Map(monthlyRates.map((d) => [d.date.substring(0, 7), d.value]))
        const assetsMap = new Map(monthlyAssets.map((d) => [d.date.substring(0, 7), d.value]))
        const allMonths = [...new Set([...rateMap.keys(), ...assetsMap.keys()])].sort()

        allMonths.forEach((month) => {
          const rate = rateMap.get(month) ?? historical[historical.length - 1]?.x ?? 0
          const assets = assetsMap.get(month) ?? historical[historical.length - 1]?.y ?? 0
          if (!isNaN(rate) && !isNaN(assets)) {
            historical.push({ x: rate, y: assets, date: `${month}-01`, timestamp: new Date(`${month}-01`).getTime() })
          }
        })

        if (historical.length === 0) {
          const fallbackData = generateFallbackData(country)
          setHistoricalData(fallbackData)
          setCurrentRate(fallbackData[fallbackData.length - 1].x)
          setCurrentAssets(fallbackData[fallbackData.length - 1].y)
        } else {
          setHistoricalData(historical)
          setCurrentRate(historical[historical.length - 1].x)
          setCurrentAssets(historical[historical.length - 1].y)
        }

        setForecastData(
          generateForecast(
            historical.length > 0 ? historical[historical.length - 1] : generateFallbackData(country)[0],
            projectionModel,
            marketRatesObservations,
            country,
          ),
        )
      } catch (error) {
        console.error("Error loading data:", error)
        setError(error instanceof Error ? error.message : "Unknown error occurred")

        // Provide fallback data even on error
        const fallbackData = generateFallbackData(country)
        setHistoricalData(fallbackData)
        setCurrentRate(fallbackData[fallbackData.length - 1].x)
        setCurrentAssets(fallbackData[fallbackData.length - 1].y)
        setForecastData(generateForecast(fallbackData[fallbackData.length - 1], projectionModel, [], country))
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [currentTimeframe, country, projectionModel])

  const getCurrentQuadrant = () => {
    // US thresholds
    const usRateThreshold = 4
    const usAssetsThreshold = 8

    // Canadian thresholds based on provided text
    const caAssetsHighThreshold = 300 // Billions
    const caAssetsLowThreshold = 175 // Billions
    const caRateChangeThreshold = 0.25 // 25 basis points

    let rate_3m_change = 0
    if (country === "ca" && historicalData.length > 0) {
      const lastPoint = historicalData[historicalData.length - 1]
      const lastDate = new Date(lastPoint.date + "T00:00:00")
      const threeMonthsAgoDate = new Date(lastDate)
      threeMonthsAgoDate.setMonth(lastDate.getMonth() - 3)

      // Find the historical data point closest to 3 months ago
      let closestPoint = historicalData[0]
      let minDiff = Math.abs(threeMonthsAgoDate.getTime() - (closestPoint.timestamp || 0))

      for (let i = 1; i < historicalData.length; i++) {
        const diff = Math.abs(threeMonthsAgoDate.getTime() - (historicalData[i].timestamp || 0))
        if (diff < minDiff) {
          minDiff = diff
          closestPoint = historicalData[i]
        }
      }
      rate_3m_change = currentRate - closestPoint.x
    }

    if (country === "us") {
      if (currentRate >= usRateThreshold && currentAssets >= usAssetsThreshold)
        return {
          name: "Quadrant I: Expansion",
          desc: "High liquidity, rising rates",
          color: "green",
          allocation: "0-50% B/C",
          advice:
            "Economic expansion phase with central bank normalizing policy. Favor balanced growth stocks with strong fundamentals. Tech and cyclical sectors perform well. Moderate risk tolerance as liquidity remains ample but rates are rising.",
        }
      if (currentRate >= usRateThreshold && currentAssets < usAssetsThreshold)
        return {
          name: "Quadrant II: Tightening",
          desc: "Low liquidity, rising rates",
          color: "yellow",
          allocation: "0-20% Stock A",
          advice:
            "Central bank actively cooling the economy through rate hikes and balance sheet reduction. This is the most challenging environment for risk assets. Focus on defensive stocks with strong cash flows, low debt, and pricing power. Utilities, healthcare, and consumer staples outperform.",
        }
      if (currentRate < usRateThreshold && currentAssets < usAssetsThreshold)
        return {
          name: "Quadrant III: Contraction",
          desc: "Low liquidity, falling rates",
          color: "red",
          allocation: "0-50% B/C",
          advice:
            "Economic weakness with central bank cutting rates but liquidity still constrained. Markets may be bottoming but uncertainty remains high. Cautious positioning with quality stocks that can weather the storm. Look for companies with strong balance sheets and defensive characteristics.",
        }
      return {
        name: "Quadrant IV: Easing",
        desc: "High liquidity, falling rates",
        color: "blue",
        allocation: "100% Stock D",
        advice:
          "Most bullish environment for risk assets. Central bank providing maximum stimulus with low rates and expanding balance sheet. Favor high-growth, high-beta stocks. Tech, crypto, and speculative assets thrive. This is the time for aggressive growth positioning.",
      }
    } else {
      // Canadian Quadrant Logic
      const assetsHigh = currentAssets >= caAssetsHighThreshold
      const assetsLow = currentAssets <= caAssetsLowThreshold
      const rateRising = rate_3m_change >= caRateChangeThreshold
      const rateFalling = rate_3m_change <= -caRateChangeThreshold
      const rateFlat = !rateRising && !rateFalling

      if (assetsHigh && rateRising)
        return {
          name: "Quadrant I: Expansion",
          desc: "High liquidity, rising rates",
          color: "green",
          allocation: "Risk-on, cyclicals & small-caps outperform",
          advice:
            "Economic expansion phase with central bank normalizing policy. Favor balanced growth stocks with strong fundamentals. Tech and cyclical sectors perform well. Moderate risk tolerance as liquidity remains ample but rates are rising.",
        }
      if (assetsLow && rateRising)
        return {
          name: "Quadrant II: Tightening",
          desc: "Low liquidity, rising rates",
          color: "yellow",
          allocation: "Late-cycle; higher volatility, multiple compression",
          advice:
            "Central bank actively cooling the economy through rate hikes and balance sheet reduction. This is the most challenging environment for risk assets. Focus on defensive stocks with strong cash flows, low debt, and pricing power. Utilities, healthcare, and consumer staples outperform.",
        }
      if (assetsLow && rateFalling)
        return {
          name: "Quadrant III: Contraction",
          desc: "Low liquidity, falling rates",
          color: "red",
          allocation: "Economy softens; defensives, quality balance sheets favored",
          advice:
            "Economic weakness with central bank cutting rates but liquidity still constrained. Markets may be bottoming but uncertainty remains high. Cautious positioning with quality stocks that can weather the storm. Look for companies with strong balance sheets and defensive characteristics.",
        }
      if (assetsHigh && rateFalling)
        return {
          name: "Quadrant IV: Easing",
          desc: "High liquidity, falling rates",
          color: "blue",
          allocation: "Early-cycle reflation; broad rally in risk assets",
          advice:
            "Most bullish environment for risk assets. Central bank providing maximum stimulus with low rates and expanding balance sheet. Favor high-growth, high-beta stocks. Tech, crypto, and speculative assets thrive. This is the time for aggressive growth positioning.",
        }
      return {
        name: "Neutral / Transition",
        desc: "Mid-zone liquidity, flat rates",
        color: "gray", // Using gray for neutral/transition
        allocation: "Uncertain; monitor for decisive moves",
        advice:
          "The market is currently in a neutral or transitional phase. Liquidity is neither clearly high nor low, and rates are flat. The next decisive move by the Bank of Canada (a hike or a cut) will determine the next quadrant.",
      }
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

  const PinnedLabel = ({ viewBox }: any) => {
    if (!viewBox || !pinnedPoint) return null
    const cx = Number(viewBox.cx ?? viewBox.x ?? 0)
    const cy = Number(viewBox.cy ?? viewBox.y ?? 0)

    // Bubble dimensions and offset
    const bubbleWidth = 240
    const bubbleHeight = 88
    const offsetX = 12
    const offsetY = 16

    // Position bubble above-right of the point, fallback if near top edge
    const bx = cx + offsetX
    const by = Math.max(8, cy - bubbleHeight - offsetY)

    const dateStr = pinnedPoint.date
      ? new Date(pinnedPoint.date).toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "n/a"

    return (
      <g transform={`translate(${bx}, ${by})`} style={{ pointerEvents: "auto" }}>
        <rect
          x={0}
          y={0}
          rx={8}
          ry={8}
          width={bubbleWidth}
          height={bubbleHeight}
          fill="rgba(17, 24, 39, 0.95)"
          stroke="rgba(255,255,255,0.15)"
          strokeWidth={1}
        />
        {/* Close button */}
        <g
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation()
            setPinnedPoint(null)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              setPinnedPoint(null)
            }
          }}
          transform={`translate(${bubbleWidth - 22}, 6)`}
          style={{ cursor: "pointer" }}
          aria-label="Close pinned tooltip"
        >
          <rect x={0} y={0} width={16} height={16} rx={3} ry={3} fill="rgba(255,255,255,0.08)" />
          <text
            x={8}
            y={12}
            textAnchor="middle"
            fontSize="12"
            fill="rgba(255,255,255,0.7)"
            style={{ userSelect: "none" }}
          >
            {"×"}
          </text>
        </g>

        <foreignObject x={12} y={8} width={20} height={15}>
          <img
            src={country === "us" ? "/images/us-flag.png" : "/images/canada-flag.png"}
            alt={country === "us" ? "US" : "Canada"}
            className="w-5 h-3 object-cover rounded-sm"
          />
        </foreignObject>

        {/* Text content */}
        <text x={38} y={22} fontSize="12" fill="rgba(255,255,255,0.9)" fontWeight="700">
          {country === "us" ? "Federal Reserve" : "Bank of Canada"}
        </text>
        <text x={12} y={40} fontSize="12" fill="rgba(255,255,255,0.9)">
          {"Date: "}
          <tspan fontWeight="700">{dateStr}</tspan>
        </text>
        <text x={12} y={58} fontSize="12" fill="hsl(210 100% 70%)">
          {country === "us" ? "Rate: " : "Overnight: "}
          <tspan fontWeight="700">{pinnedPoint.x.toFixed(3)}%</tspan>
        </text>
        <text x={12} y={76} fontSize="12" fill="hsl(145 63% 49%)">
          {country === "us" ? "Balance: " : "Assets: "}
          <tspan fontWeight="700">
            {"$"}
            {pinnedPoint.y.toFixed(3)}
            {country === "us" ? "T" : "B"}
          </tspan>
        </text>
      </g>
    )
  }

  // Custom component to render quadrant labels
  const QuadrantLabels = ({
    currentQuadrant,
    country,
  }: {
    currentQuadrant: ReturnType<typeof getCurrentQuadrant>
    country: "us" | "ca"
  }) => {
    // US thresholds
    const usRateThreshold = 4
    const usAssetsThreshold = 8

    // Canadian thresholds
    const caAssetsHighThreshold = 300 // Billions
    const caAssetsLowThreshold = 175 // Billions
    const caRateThreshold = 2.75 // Current policy rate (for reference line)

    const usLabels = (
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

    const caLabels = (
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
          Risk-on, cyclicals & small-caps
        </text>
        <text x="75%" y="28%" textAnchor="middle" style={{ fill: "hsl(var(--muted-foreground))", fontSize: "0.75rem" }}>
          Assets ≥ 300bn, Rates Rising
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
          Late-cycle; higher volatility
        </text>
        <text x="75%" y="78%" textAnchor="middle" style={{ fill: "hsl(var(--muted-foreground))", fontSize: "0.75rem" }}>
          Assets ≤ 175bn, Rates Rising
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
          Economy softens; defensives
        </text>
        <text x="25%" y="78%" textAnchor="middle" style={{ fill: "hsl(var(--muted-foreground))", fontSize: "0.75rem" }}>
          Assets ≤ 175bn, Rates Falling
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
          Early-cycle reflation; broad rally
        </text>
        <text x="25%" y="28%" textAnchor="middle" style={{ fill: "hsl(var(--muted-foreground))", fontSize: "0.75rem" }}>
          Assets ≥ 300bn, Rates Falling
        </text>
      </g>
    )

    return (
      <>
        {country === "us" ? usLabels : caLabels}
        {currentQuadrant.name === "Neutral / Transition" && country === "ca" && (
          <text
            x="50%"
            y="50%"
            textAnchor="middle"
            style={{ fill: "hsl(var(--muted-foreground))", fontSize: "1.25rem", fontWeight: "bold" }}
          >
            Neutral / Transition
          </text>
        )}
      </>
    )
  }

  if (error) {
    return (
      <div className="flex h-full flex-col gap-6 pb-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {country === "us" ? "Federal Reserve" : "Bank of Canada"} Liquidity Tracker
          </h2>
          <p className="mt-2 text-lg leading-8 text-gray-400">
            Quadrant Analysis: {country === "us" ? "Fed Funds Rate" : "Overnight Rate"} vs.{" "}
            {country === "us" ? "Fed Balance Sheet" : "BoC Balance Sheet"}
          </p>
        </div>
        <Card className="p-6">
          <div className="text-center">
            <p className="text-red-400 mb-2">Error loading data</p>
            <p className="text-sm text-muted-foreground">{error}</p>
            <p className="text-xs text-muted-foreground mt-2">
              {country === "ca" ? "Canadian central bank data may not be available in FRED" : "Please try again later"}
            </p>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-6 pb-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          {country === "us" ? "Federal Reserve" : "Bank of Canada"} Liquidity Tracker
        </h2>
        <p className="mt-2 text-lg leading-8 text-gray-400">
          Quadrant Analysis: {country === "us" ? "Fed Funds Rate" : "Overnight Rate"} vs.{" "}
          {country === "us" ? "Fed Balance Sheet" : "BoC Balance Sheet"}
        </p>
      </div>

      <div className="flex justify-center gap-4 items-center">
        <div className="flex justify-center gap-2">
          {[10, 5, 3, 2, 1].map((years) => (
            <Button
              key={years}
              variant="ghost"
              onClick={() => setCurrentTimeframe(years)}
              size="sm"
              className={cn(
                "text-xs",
                currentTimeframe === years
                  ? "bg-gray-600 text-white hover:bg-gray-500"
                  : "text-gray-400 hover:text-white hover:bg-gray-800",
              )}
            >
              {years}Y
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-muted p-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setProjectionModel("market")}
            className={cn(
              "text-xs",
              projectionModel === "market"
                ? "bg-gray-600 text-white hover:bg-gray-500"
                : "text-gray-400 hover:text-white hover:bg-gray-800",
            )}
          >
            Market Implied
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setProjectionModel("fomc")}
            className={cn(
              "text-xs",
              projectionModel === "fomc"
                ? "bg-gray-600 text-white hover:bg-gray-500"
                : "text-gray-400 hover:text-white hover:bg-gray-800",
            )}
          >
            {country === "us" ? "FOMC SEP" : "BoC Projections"}
          </Button>
        </div>
      </div>

      <div className="flex-grow h-[500px] lg:h-[70vh]">
        <Card className="h-full p-2">
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <p>Loading Chart Data...</p>
            </div>
          ) : error ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <p className="text-red-400 mb-2">Error loading chart data</p>
                <p className="text-sm text-gray-400">{error}</p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={[...historicalData, ...forecastData]}
                margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="x"
                  type="number"
                  domain={["dataMin - 0.5", "dataMax + 0.5"]}
                  tickFormatter={(value) => `${value.toFixed(1)}%`}
                  stroke="#9ca3af"
                />
                <YAxis
                  dataKey="y"
                  type="number"
                  domain={["dataMin - 1", "dataMax + 1"]}
                  tickFormatter={(value) => `$${value.toFixed(1)}${country === "us" ? "T" : "B"}`}
                  stroke="#9ca3af"
                />

                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ strokeDasharray: "3 3", stroke: "#60a5fa" }}
                  isAnimationActive={true}
                  animationDuration={200}
                />

                <Line
                  type="monotone"
                  dataKey="y"
                  data={historicalData}
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                  connectNulls={false}
                  isAnimationActive={true}
                  animationDuration={1000}
                />

                {/* Historical data points */}
                <Scatter data={historicalData} fill="#3b82f6" stroke="#1e40af" strokeWidth={1} />

                {/* Forecast data points */}
                <Scatter data={forecastData} fill="#10b981" stroke="#059669" strokeWidth={1} />

                {/* Current position */}
                <Scatter
                  name="Current"
                  data={[{ x: currentRate, y: currentAssets, date: new Date().toISOString().split("T")[0] }]}
                  fill="#fbbf24"
                  shape="circle"
                  onClick={(entry: any) => {
                    if (entry && typeof entry.x === "number" && typeof entry.y === "number") {
                      setPinnedPoint(entry as DataPoint)
                    }
                  }}
                />

                {pinnedPoint && (
                  <ReferenceDot x={pinnedPoint.x} y={pinnedPoint.y} r={0} isFront>
                    <Label content={<PinnedLabel />} />
                  </ReferenceDot>
                )}

                <QuadrantLabels currentQuadrant={quadrant} country={country} />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* Quadrant Description Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card
          className={cn(
            "border-green-500/20 bg-green-500/5",
            quadrant.name === "Quadrant I: Expansion" && "ring-2 ring-green-400",
          )}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-green-400">Quadrant I: Expansion</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {country === "us"
                ? "High liquidity and rising rates indicate economic expansion. The central bank is normalizing policy as the economy grows. This is typically a favorable environment for risk assets."
                : "Assets ≥ CAD 300bn (High Liquidity) and net +25bp or more in the target overnight rate over the last 90 days (Rising Rates). Typical macro/market tone: Risk-on, cyclicals & small-caps outperform."}
            </p>
          </CardContent>
        </Card>
        <Card
          className={cn(
            "border-yellow-500/20 bg-yellow-500/5",
            quadrant.name === "Quadrant II: Tightening" && "ring-2 ring-yellow-400",
          )}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-yellow-400">Quadrant II: Tightening</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {country === "us"
                ? "Low liquidity and rising rates suggest monetary tightening. The central bank is actively cooling the economy. This environment often leads to market volatility and corrections."
                : "Assets ≤ CAD 175bn (Low Liquidity) and net +25bp or more in the target overnight rate over the last 90 days (Rising Rates). Typical macro/market tone: Late-cycle; higher volatility, multiple compression."}
            </p>
          </CardContent>
        </Card>
        <Card
          className={cn(
            "border-red-500/20 bg-red-500/5",
            quadrant.name === "Quadrant III: Contraction" && "ring-2 ring-red-400",
          )}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-red-400">Quadrant III: Contraction</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {country === "us"
                ? "Low liquidity and falling rates indicate economic contraction. The central bank is cutting rates to stimulate growth. Markets may be bottoming but uncertainty remains high."
                : "Assets ≤ CAD 175bn (Low Liquidity) and net -25bp or more in the target overnight rate over the last 90 days (Falling Rates). Typical macro/market tone: Economy softens; defensives, quality balance sheets favored."}
            </p>
          </CardContent>
        </Card>
        <Card
          className={cn(
            "border-blue-500/20 bg-blue-500/5",
            quadrant.name === "Quadrant IV: Easing" && "ring-2 ring-blue-400",
          )}
        >
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-blue-400">Quadrant IV: Easing</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {country === "us"
                ? "High liquidity and falling rates represent monetary easing. The central bank is providing stimulus to support the economy. This is typically bullish for asset prices."
                : "Assets ≥ CAD 300bn (High Liquidity) and net -25bp or more in the target overnight rate over the last 90 days (Falling Rates). Typical macro/market tone: Early-cycle reflation; broad rally in risk assets."}
            </p>
          </CardContent>
        </Card>
        {country === "ca" && quadrant.name === "Neutral / Transition" && (
          <Card className={cn("border-gray-500/20 bg-gray-500/5", "ring-2 ring-gray-400")}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-gray-400">Neutral / Transition</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground">
                Mid-zone liquidity, flat rates. The market is currently in a neutral or transitional phase. Liquidity is
                neither clearly high nor low, and rates are flat. The next decisive move by the Bank of Canada (a hike
                or a cut) will determine the next quadrant.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Current {country === "us" ? "Fed Funds Rate" : "Overnight Rate"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currentRate.toFixed(2)}%</div>
            <p className="text-xs text-muted-foreground">
              {country === "us" ? "Effective federal funds rate" : "Bank of Canada overnight rate"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {country === "us" ? "Fed Balance Sheet" : "BoC Balance Sheet"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${currentAssets.toFixed(2)}
              {country === "us" ? "T" : "B"}
            </div>
            <p className="text-xs text-muted-foreground">
              Total assets held by the {country === "us" ? "Federal Reserve" : "Bank of Canada"}
            </p>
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
          <CardDescription>
            Investment allocation guidance based on current central bank policy quadrant.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold text-foreground mb-3">Current Environment: {quadrant.name}</h3>
              <div className="space-y-2">
                <div
                  className={`p-4 bg-${quadrant.color}-500/10 border border-${quadrant.color}-500/20 rounded-lg ${
                    quadrant.name === "Neutral / Transition" ? "bg-gray-500/10 border-gray-500/20" : ""
                  }`}
                >
                  <p
                    className={`font-medium mb-2 ${
                      quadrant.name === "Neutral / Transition" ? "text-gray-400" : `text-${quadrant.color}-400`
                    }`}
                  >
                    {quadrant.desc}
                  </p>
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
              The central bank's policy stance directly impacts asset valuations through the cost of capital (WACC). In
              easing environments, cheap money flows to growth assets. In tightening cycles, investors demand immediate
              cash flows and defensive characteristics.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Policy Insights</CardTitle>
          <CardDescription>
            How current {country === "us" ? "Federal Reserve" : "Bank of Canada"} policy impacts the economy and you.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-4">
          <p>
            The {country === "us" ? "Federal Reserve's" : "Bank of Canada's"} dual mandate is to promote maximum
            employment and stable prices. Its primary tools are the{" "}
            {country === "us" ? "Federal Funds Rate" : "Overnight Rate"} and its balance sheet. Currently, the{" "}
            {country === "us" ? "Fed" : "BoC"} is in a{" "}
            <span className="text-primary font-semibold">{quadrant.name}</span> phase, characterized by{" "}
            <span className="text-primary font-semibold">{quadrant.desc.toLowerCase()}</span>.
          </p>
          <p>
            <strong className="text-foreground">For the Economy:</strong> A higher{" "}
            {country === "us" ? "Fed Funds Rate" : "Overnight Rate"} makes borrowing more expensive, which can slow down
            economic activity to combat inflation. Balance sheet reduction (Quantitative Tightening) removes liquidity
            from the financial system, further tightening financial conditions.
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
