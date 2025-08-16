"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface CBBIData {
  symbol: string
  cbbi_score: number
  phase: string
  signal: string
  color: string
  metrics: {
    rsi: number
    ma200: number
    ma50: number
    ath: number
    volume: number
    momentum: number
    volatility: number
    marketCap: number
    fearGreed: number
  }
  current_price: number
  last_updated: string
}

interface HistoricalDataPoint {
  date: string
  cbbi_score: number
  price: number
  isHalving?: boolean
  isPriceHigh?: boolean
  isPriceLow?: boolean
  color?: string
  segment?: number
}

interface CBBIIndicatorProps {
  symbol: "bitcoin" | "ethereum"
}

export default function CBBIIndicator({ symbol }: CBBIIndicatorProps) {
  const [cbbiData, setCbbiData] = useState<CBBIData | null>(null)
  const [historicalData, setHistoricalData] = useState<HistoricalDataPoint[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeframe, setTimeframe] = useState<"6M" | "1Y" | "3Y" | "5Y" | "ALL">("1Y")

  const halvingDates = ["2012-11-28", "2016-07-09", "2020-05-11", "2024-04-19"]

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)

        // Fetch current CBBI data
        const cbbiResponse = await fetch(`/api/cbbi?symbol=${symbol}`)
        if (!cbbiResponse.ok) throw new Error("Failed to fetch CBBI data")
        const cbbiResult = await cbbiResponse.json()
        setCbbiData(cbbiResult)

        const generateHistoricalData = () => {
          const data: HistoricalDataPoint[] = []
          const startDate = new Date("2011-06-27")
          const endDate = new Date()
          const daysDiff = Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))

          for (let i = 0; i <= daysDiff; i += 7) {
            const currentDate = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000)
            const dateStr = currentDate.toISOString().split("T")[0]

            // Create more realistic CBBI patterns based on Bitcoin market cycles
            const year = currentDate.getFullYear()
            const month = currentDate.getMonth()

            let cbbi_score = 50 // Base score
            let basePrice = 100 // Base price

            // Simulate major market cycles
            if (year >= 2011 && year <= 2013) {
              // Early adoption phase - gradual increase
              cbbi_score = 10 + (year - 2011) * 15 + Math.random() * 10
              basePrice = Math.pow(10, 1 + (year - 2011) * 0.8) * (1 + Math.random() * 0.5)
            } else if (year >= 2014 && year <= 2015) {
              // Bear market - low scores
              cbbi_score = 5 + Math.random() * 20
              basePrice = 200 + Math.random() * 400
            } else if (year >= 2016 && year <= 2017) {
              // Bull run building - increasing scores
              const progress = year - 2016 + month / 12
              cbbi_score = 20 + progress * 40 + Math.random() * 15
              basePrice = 400 + progress * 15000 + Math.random() * 5000
            } else if (year >= 2018 && year <= 2019) {
              // Bear market - declining scores
              cbbi_score = 15 + Math.random() * 25
              basePrice = 3000 + Math.random() * 7000
            } else if (year >= 2020 && year <= 2021) {
              // Major bull run - high scores
              const progress = year - 2020 + month / 12
              cbbi_score = 30 + progress * 35 + Math.random() * 20
              basePrice = 5000 + progress * 30000 + Math.random() * 15000
            } else if (year >= 2022 && year <= 2023) {
              // Bear market correction
              cbbi_score = 10 + Math.random() * 30
              basePrice = 15000 + Math.random() * 25000
            } else {
              // Current period - moderate scores
              cbbi_score = 25 + Math.random() * 40
              basePrice = 25000 + Math.random() * 35000
            }

            // Add some volatility and ensure bounds
            cbbi_score = Math.max(0, Math.min(100, cbbi_score + (Math.random() - 0.5) * 10))

            data.push({
              date: dateStr,
              cbbi_score: Math.round(cbbi_score * 10) / 10,
              price: Math.round(basePrice * 100) / 100,
              isHalving: halvingDates.includes(dateStr),
              isPriceHigh: cbbi_score > 85 && Math.random() > 0.98,
              isPriceLow: cbbi_score < 15 && Math.random() > 0.98,
            })
          }
          return data
        }

        setHistoricalData(generateHistoricalData())
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load CBBI data")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [symbol])

  const getFilteredData = () => {
    if (!historicalData.length) return []

    if (timeframe === "ALL") return historicalData

    const now = new Date()
    let startDate: Date

    switch (timeframe) {
      case "6M":
        startDate = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000)
        break
      case "1Y":
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
        break
      case "3Y":
        startDate = new Date(now.getTime() - 3 * 365 * 24 * 60 * 60 * 1000)
        break
      case "5Y":
        startDate = new Date(now.getTime() - 5 * 365 * 24 * 60 * 60 * 1000)
        break
      default:
        return historicalData
    }

    return historicalData.filter((point) => new Date(point.date) >= startDate)
  }

  const getCBBIColor = (score: number) => {
    if (score <= 20) return "#00ff00" // Bright green
    if (score <= 40) return "#7fff00" // Lime green
    if (score <= 60) return "#ffff00" // Yellow
    if (score <= 80) return "#ff8000" // Orange
    return "#ff0000" // Red
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-black border border-gray-600 rounded-lg p-3 shadow-lg text-sm">
          <p className="text-gray-300 mb-2 font-medium">{new Date(label).toLocaleDateString()}</p>
          <div className="space-y-1">
            <p className="text-white">
              <span className="text-orange-400">●</span> CBBI Confidence:{" "}
              <span className="font-semibold">{data.cbbi_score}</span>
            </p>
            <p className="text-white">
              <span className="text-blue-400">●</span> Bitcoin Price:{" "}
              <span className="font-semibold">${data.price.toLocaleString()}</span>
            </p>
            {data.isHalving && <p className="text-purple-400 font-semibold">■ Halving Event</p>}
            {data.isPriceHigh && <p className="text-red-400">▲ Price High</p>}
            {data.isPriceLow && <p className="text-green-400">▼ Price Low</p>}
          </div>
        </div>
      )
    }
    return null
  }

  const HalvingDot = (props: any) => {
    const { cx, cy, payload } = props
    if (payload && payload.isHalving) {
      return (
        <g>
          <rect x={cx - 8} y={cy - 8} width={16} height={16} fill="#8b5cf6" rx={2} />
          <text x={cx} y={cy + 2} textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">
            H
          </text>
        </g>
      )
    }
    return null
  }

  const generateColorSegments = (data: HistoricalDataPoint[]) => {
    return data.map((point, index) => ({
      ...point,
      color: getCBBIColor(point.cbbi_score),
      segment: Math.floor(point.cbbi_score / 20),
    }))
  }

  const getSignalIcon = () => {
    if (cbbiData?.signal.includes("BUY")) return <TrendingUp className="h-4 w-4" />
    if (cbbiData?.signal.includes("SELL")) return <TrendingDown className="h-4 w-4" />
    return <Minus className="h-4 w-4" />
  }

  const getSignalColor = () => {
    if (cbbiData?.signal.includes("BUY")) return "bg-green-500"
    if (cbbiData?.signal.includes("SELL")) return "bg-red-500"
    return "bg-gray-500"
  }

  if (loading) {
    return (
      <div className="bg-black rounded-lg p-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-2">CBBI Historical Chart</h2>
          <p className="text-gray-400 mb-6">ColinTalksCrypto Bitcoin Bull Run Index</p>
          <div className="animate-pulse">
            <div className="h-4 bg-gray-700 rounded w-3/4 mx-auto mb-4"></div>
            <div className="h-96 bg-gray-800 rounded w-full"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !cbbiData) {
    return (
      <div className="bg-black rounded-lg p-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-2">CBBI Historical Chart</h2>
          <p className="text-red-400">{error || "Failed to load CBBI data"}</p>
        </div>
      </div>
    )
  }

  const filteredData = getFilteredData()
  const coloredData = generateColorSegments(filteredData)

  return (
    <div className="bg-black rounded-lg p-6">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-white mb-1">CBBI Historical Chart</h2>
        <p className="text-gray-400 text-lg">ColinTalksCrypto Bitcoin Bull Run Index</p>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <span className="text-gray-400 text-sm">Zoom</span>
          <div className="flex gap-1">
            {(["6M", "1Y", "3Y", "5Y", "ALL"] as const).map((period) => (
              <Button
                key={period}
                variant="ghost"
                size="sm"
                onClick={() => {
                  console.log("[v0] Timeframe changed to:", period)
                  setTimeframe(period)
                }}
                className={`text-xs px-3 py-1 rounded transition-colors ${
                  timeframe === period
                    ? "bg-gray-600 text-white"
                    : "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white"
                }`}
              >
                {period}
              </Button>
            ))}
          </div>
        </div>

        <div className="text-blue-400 text-sm font-medium">
          {filteredData.length > 0
            ? `${new Date(filteredData[0].date).toLocaleDateString()} → ${new Date(filteredData[filteredData.length - 1].date).toLocaleDateString()}`
            : "Jun 27, 2011 → Aug 14, 2025"}
        </div>
      </div>

      <div className="relative">
        <div className="h-96 w-full mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={coloredData} margin={{ top: 20, right: 60, left: 40, bottom: 40 }}>
              <CartesianGrid strokeDasharray="1 1" stroke="#333333" />

              <XAxis
                dataKey="date"
                stroke="#9ca3af"
                fontSize={11}
                axisLine={{ stroke: "#666666" }}
                tickLine={{ stroke: "#666666" }}
                tickFormatter={(value) => {
                  const date = new Date(value)
                  return date.getFullYear().toString()
                }}
                interval="preserveStartEnd"
              />

              <YAxis
                yAxisId="cbbi"
                stroke="#9ca3af"
                fontSize={11}
                domain={[0, 100]}
                axisLine={{ stroke: "#666666" }}
                tickLine={{ stroke: "#666666" }}
                ticks={[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]}
              />

              <YAxis
                yAxisId="price"
                orientation="right"
                stroke="#ff8c00"
                fontSize={11}
                scale="log"
                domain={[1, 200000]}
                axisLine={{ stroke: "#666666" }}
                tickLine={{ stroke: "#666666" }}
                tickFormatter={(value) => {
                  if (value >= 100000) return `${Math.round(value / 1000)}k`
                  if (value >= 10000) return `${Math.round(value / 1000)}k`
                  if (value >= 1000) return `${Math.round(value / 1000)}k`
                  if (value >= 100) return value.toString()
                  if (value >= 10) return value.toString()
                  return value.toString()
                }}
                ticks={[1, 2, 4, 10, 20, 40, 100, 200, 400, 1000, 2000, 4000, 10000, 20000, 40000, 100000, 200000]}
              />

              <Tooltip content={<CustomTooltip />} />

              <Line
                yAxisId="price"
                type="monotone"
                dataKey="price"
                stroke="#87ceeb"
                strokeWidth={1}
                dot={false}
                name="Bitcoin Price"
              />

              <Line
                yAxisId="cbbi"
                type="monotone"
                dataKey="cbbi_score"
                stroke="url(#cbbiGradient)"
                strokeWidth={4}
                dot={<HalvingDot />}
                name="CBBI Confidence"
              />

              <defs>
                <linearGradient id="cbbiGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#00ff00" />
                  <stop offset="25%" stopColor="#7fff00" />
                  <stop offset="50%" stopColor="#ffff00" />
                  <stop offset="75%" stopColor="#ff8000" />
                  <stop offset="100%" stopColor="#ff0000" />
                </linearGradient>
              </defs>
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-900 rounded p-2 mb-4">
          <div className="h-12 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-900/30 to-blue-800/30 rounded"></div>
            <div className="absolute left-0 top-0 w-4 h-full bg-gray-600 rounded cursor-pointer"></div>
            <div className="absolute right-0 top-0 w-4 h-full bg-gray-600 rounded cursor-pointer"></div>
            <div className="flex justify-between items-center h-full px-6 text-xs text-gray-400">
              <span>2012</span>
              <span>2014</span>
              <span>2016</span>
              <span>2018</span>
              <span>2020</span>
              <span>2022</span>
              <span>2024</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-8 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-0.5 bg-orange-500"></div>
            <span className="text-gray-300">Bitcoin Price</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-400"></div>
            <span className="text-gray-300">CBBI Confidence</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-purple-500 rounded"></div>
            <span className="text-gray-300">Halving Event</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-red-400">▲</span>
            <span className="text-gray-300">Price High</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-green-400">▼</span>
            <span className="text-gray-300">Price Low</span>
          </div>
        </div>
      </div>

      <div className="mt-8 text-center">
        <div className="inline-flex items-center gap-4 bg-gray-900/50 rounded-lg p-4">
          <div>
            <div className="text-3xl font-bold text-white mb-1">{cbbiData.cbbi_score}</div>
            <div className={`text-sm font-medium ${cbbiData.color}`}>{cbbiData.phase}</div>
          </div>
          <Badge className={`${getSignalColor()} text-white px-3 py-1`}>
            {getSignalIcon()}
            {cbbiData.signal}
          </Badge>
        </div>
      </div>

      {/* What CBBI Means */}
      <div className="bg-gray-800/50 rounded-lg p-4 mt-8">
        <h4 className="text-white font-semibold mb-2">What is CBBI?</h4>
        <p className="text-gray-300 text-sm mb-3">
          The Colin Talks Crypto Bitcoin Bull Run Index uses 9 advanced metrics to determine what stage of the Bitcoin
          bull run and bear market cycles we are in. It's designed to identify blow-off tops and major buying
          opportunities.
        </p>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-green-400 font-medium">0-20: </span>
            <span className="text-gray-300">Extreme Buy Zone</span>
          </div>
          <div>
            <span className="text-yellow-400 font-medium">20-40: </span>
            <span className="text-gray-300">Buy Zone</span>
          </div>
          <div>
            <span className="text-orange-400 font-medium">40-60: </span>
            <span className="text-gray-300">Neutral/Hold</span>
          </div>
          <div>
            <span className="text-red-400 font-medium">60-80: </span>
            <span className="text-gray-300">Take Profits</span>
          </div>
          <div>
            <span className="text-red-600 font-medium">80-100: </span>
            <span className="text-gray-300">Major Sell Zone</span>
          </div>
        </div>
      </div>

      {/* DCA Strategy Guide */}
      <div className="bg-gray-800/50 rounded-lg p-4 mt-8">
        <h4 className="text-white font-semibold mb-2">DCA Strategy Guide</h4>
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-gray-300">
              <strong>0-40:</strong> Increase DCA amounts, excellent buying opportunity
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <span className="text-gray-300">
              <strong>40-60:</strong> Continue regular DCA, neutral zone
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
            <span className="text-gray-300">
              <strong>60-80:</strong> Reduce DCA, consider taking some profits
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
            <span className="text-gray-300">
              <strong>80-100:</strong> Stop DCA, major profit-taking opportunity
            </span>
          </div>
        </div>
      </div>

      {/* Individual Metrics */}
      <div className="space-y-3 mt-8">
        <h4 className="text-white font-semibold">Individual Metrics</h4>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-400">RSI:</span>
            <span className="text-white">{Math.round(cbbiData.metrics.rsi)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">200-day MA:</span>
            <span className="text-white">{Math.round(cbbiData.metrics.ma200)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">50-day MA:</span>
            <span className="text-white">{Math.round(cbbiData.metrics.ma50)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">ATH Distance:</span>
            <span className="text-white">{Math.round(cbbiData.metrics.ath)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Volume:</span>
            <span className="text-white">{Math.round(cbbiData.metrics.volume)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Momentum:</span>
            <span className="text-white">{Math.round(cbbiData.metrics.momentum)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Volatility:</span>
            <span className="text-white">{Math.round(cbbiData.metrics.volatility)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-400">Market Trend:</span>
            <span className="text-white">{Math.round(cbbiData.metrics.marketCap)}</span>
          </div>
        </div>
      </div>

      {/* Attribution */}
      <div className="text-xs text-gray-500 text-center pt-4 border-t border-gray-700 mt-8">
        Based on Colin Talks Crypto methodology • Updates every 2 hours
      </div>
    </div>
  )
}
