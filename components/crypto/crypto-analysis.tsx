"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import DCAValuationMetrics from "./dca-valuation-metrics"
import CBBIIndicator from "./cbbi-indicator"

interface CryptoMetric {
  symbol: string
  metric: string
  value: number
  timestamp: string
  cached?: boolean
  stale?: boolean
  mock?: boolean
}

interface CryptoData {
  price: number
  mvrv: number
  nupl: number
  mvrvStatus: "bullish" | "bearish" | "neutral"
  nuplStatus: "bullish" | "bearish" | "neutral"
  exchangeInflows: number
  exchangeOutflows: number
  whaleHoldings: number
  activeAddresses: number
  transactionVolume: number
  supply: number
  priceHistory: Array<{ date: string; price: number; mvrv: number; nupl: number }>
  exchangeFlow: Array<{ date: string; inflows: number; outflows: number }>
}

const getMetricStatus = (metric: string, value: number): "bullish" | "bearish" | "neutral" => {
  if (metric === "MVRV") {
    if (value > 1.5) return "bullish"
    if (value < 1.0) return "bearish"
    return "neutral"
  } else if (metric === "NUPL") {
    if (value > 0.25) return "bullish"
    if (value < -0.25) return "bearish"
    return "neutral"
  }
  return "neutral"
}

const getStatusColor = (status: "bullish" | "bearish" | "neutral"): string => {
  switch (status) {
    case "bullish":
      return "text-green-400"
    case "bearish":
      return "text-red-400"
    case "neutral":
      return "text-gray-400"
  }
}

const getStatusBgColor = (status: "bullish" | "bearish" | "neutral"): string => {
  switch (status) {
    case "bullish":
      return "bg-green-500/20 border-green-500/30"
    case "bearish":
      return "bg-red-500/20 border-red-500/30"
    case "neutral":
      return "bg-gray-500/20 border-gray-500/30"
  }
}

// Mock data for other metrics (exchange flows, etc.)
const mockBTCData = {
  price: 45250,
  exchangeInflows: 1250,
  exchangeOutflows: 1890,
  whaleHoldings: 42.5,
  activeAddresses: 985000,
  transactionVolume: 15.2,
  supply: 19.8,
  priceHistory: [
    { date: "2024-01", price: 42000, mvrv: 1.65, nupl: 0.15 },
    { date: "2024-02", price: 43500, mvrv: 1.72, nupl: 0.18 },
    { date: "2024-03", price: 45250, mvrv: 1.85, nupl: 0.23 },
  ],
  exchangeFlow: [
    { date: "Week 1", inflows: 1200, outflows: 1800 },
    { date: "Week 2", inflows: 1350, outflows: 1650 },
    { date: "Week 3", inflows: 1250, outflows: 1890 },
  ],
}

const mockETHData = {
  price: 2850,
  exchangeInflows: 8500,
  exchangeOutflows: 9200,
  whaleHoldings: 38.2,
  activeAddresses: 650000,
  transactionVolume: 12.8,
  supply: 120.5,
  priceHistory: [
    { date: "2024-01", price: 2650, mvrv: 1.25, nupl: 0.12 },
    { date: "2024-02", price: 2750, mvrv: 1.35, nupl: 0.15 },
    { date: "2024-03", price: 2850, mvrv: 1.42, nupl: 0.18 },
  ],
  exchangeFlow: [
    { date: "Week 1", inflows: 8200, outflows: 8800 },
    { date: "Week 2", inflows: 8750, outflows: 9100 },
    { date: "Week 3", inflows: 8500, outflows: 9200 },
  ],
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"]

export function CryptoAnalysis() {
  const [selectedCrypto, setSelectedCrypto] = useState<"BTC" | "ETH">("BTC")
  const [cryptoData, setCryptoData] = useState<CryptoData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [priceTimeframe, setPriceTimeframe] = useState<"1W" | "1M" | "1Y">("1M")

  const fetchCryptoMetrics = async (symbol: "BTC" | "ETH") => {
    setLoading(true)
    setError(null)

    try {
      const [mvrvResponse, nuplResponse] = await Promise.all([
        fetch(`/api/crypto-metrics?symbol=${symbol}&metric=MVRV`),
        fetch(`/api/crypto-metrics?symbol=${symbol}&metric=NUPL`),
      ])

      if (!mvrvResponse.ok || !nuplResponse.ok) {
        throw new Error("Failed to fetch metrics")
      }

      const mvrvData: CryptoMetric = await mvrvResponse.json()
      const nuplData: CryptoMetric = await nuplResponse.json()

      const baseData = symbol === "BTC" ? mockBTCData : mockETHData

      setCryptoData({
        ...baseData,
        mvrv: mvrvData.value,
        nupl: nuplData.value,
        mvrvStatus: getMetricStatus("MVRV", mvrvData.value),
        nuplStatus: getMetricStatus("NUPL", nuplData.value),
      })
    } catch (err) {
      console.error("Error fetching crypto metrics:", err)
      setError("Failed to load crypto metrics")

      // Fallback to mock data
      const baseData = symbol === "BTC" ? mockBTCData : mockETHData
      setCryptoData({
        ...baseData,
        mvrv: baseData.priceHistory[baseData.priceHistory.length - 1].mvrv,
        nupl: baseData.priceHistory[baseData.priceHistory.length - 1].nupl,
        mvrvStatus: getMetricStatus("MVRV", baseData.priceHistory[baseData.priceHistory.length - 1].mvrv),
        nuplStatus: getMetricStatus("NUPL", baseData.priceHistory[baseData.priceHistory.length - 1].nupl),
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCryptoMetrics(selectedCrypto)
  }, [selectedCrypto])

  const getPriceDataForTimeframe = (timeframe: "1W" | "1M" | "1Y") => {
    const baseData = cryptoData?.priceHistory || []
    switch (timeframe) {
      case "1W":
        return baseData.slice(-7)
      case "1M":
        return baseData.slice(-30)
      case "1Y":
        return baseData
      default:
        return baseData.slice(-30)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-white">Loading crypto metrics...</div>
      </div>
    )
  }

  if (!cryptoData) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-400">Failed to load crypto data</div>
      </div>
    )
  }

  const distributionData = [
    { name: "Whales", value: cryptoData.whaleHoldings, color: "#3b82f6" },
    { name: "Institutions", value: 25.3, color: "#10b981" },
    { name: "Retail", value: 32.2, color: "#f59e0b" },
  ]

  return (
    <div className="space-y-6">
      {/* Crypto Toggle */}
      <div className="flex justify-center space-x-4">
        <Button
          variant="ghost"
          onClick={() => setSelectedCrypto("BTC")}
          size="sm"
          className={
            selectedCrypto === "BTC"
              ? "bg-gray-600 text-white hover:bg-gray-500"
              : "text-gray-400 hover:text-white hover:bg-gray-800"
          }
        >
          Bitcoin (BTC)
        </Button>
        <Button
          variant="ghost"
          onClick={() => setSelectedCrypto("ETH")}
          size="sm"
          className={
            selectedCrypto === "ETH"
              ? "bg-gray-600 text-white hover:bg-gray-500"
              : "text-gray-400 hover:text-white hover:bg-gray-800"
          }
        >
          Ethereum (ETH)
        </Button>
      </div>

      {error && (
        <div className="bg-yellow-500/10 border border-yellow-500/50 text-yellow-400 px-4 py-3 rounded">
          {error} - Showing cached data
        </div>
      )}

      {/* DCA Valuation Metrics section */}
      <Card className="bg-gray-800/30 border-gray-700">
        <CardHeader>
          <CardTitle className="text-white text-xl">DCA Valuation Analysis</CardTitle>
          <CardDescription className="text-gray-400">
            Comprehensive metrics to identify optimal Dollar Cost Averaging opportunities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DCAValuationMetrics selectedCrypto={selectedCrypto} />
        </CardContent>
      </Card>

      {/* CBBI section */}
      {selectedCrypto === "BTC" && (
        <Card className="bg-gray-800/30 border-gray-700">
          <CardHeader>
            <CardTitle className="text-white text-xl">CBBI - Colin Talks Crypto Bitcoin Bull Run Index</CardTitle>
            <CardDescription className="text-gray-400">
              Advanced composite indicator using 9 metrics to identify Bitcoin bull/bear market cycles
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <CBBIIndicator symbol="bitcoin" />

            {/* Expanded CBBI information */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <h4 className="text-white font-semibold">How CBBI Works</h4>
                <p className="text-gray-400 text-sm leading-relaxed">
                  The CBBI combines 9 different metrics including RSI, moving averages, distance from ATH, volume
                  analysis, and volatility measures. Each metric is normalized and averaged to create a composite score
                  from 0-100.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Score 0-20:</span>
                    <span className="text-green-400">Extreme Buy Zone</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Score 20-40:</span>
                    <span className="text-green-300">Buy Zone</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Score 40-60:</span>
                    <span className="text-gray-400">Neutral Zone</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Score 60-80:</span>
                    <span className="text-orange-400">Sell Zone</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Score 80-100:</span>
                    <span className="text-red-400">Extreme Sell Zone</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-white font-semibold">DCA Strategy Guide</h4>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Use CBBI to optimize your Dollar Cost Averaging strategy by adjusting purchase amounts based on market
                  cycles.
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">CBBI &lt; 30:</span>
                    <span className="text-green-400">Increase DCA 2x</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">CBBI 30-50:</span>
                    <span className="text-green-300">Normal DCA</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">CBBI 50-70:</span>
                    <span className="text-gray-400">Reduce DCA 50%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">CBBI &gt; 70:</span>
                    <span className="text-red-400">Consider Taking Profits</span>
                  </div>
                </div>
              </div>
            </div>

            {/* CBBI Historical Chart */}
            <div className="space-y-4">
              <h4 className="text-white font-semibold">CBBI Historical Chart</h4>
              <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-4">
                <img
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-ipePXho09hm7jkdHw2Uhoh8D8crY2B.png"
                  alt="CBBI Historical Chart showing Bitcoin Bull Run Index from 2011-2025 with color-coded confidence levels and Bitcoin price overlay"
                  className="w-full h-auto rounded"
                />
                <div className="mt-3 text-xs text-gray-400 space-y-1">
                  <p>• Green zones (0-40): Optimal buying opportunities during bear markets</p>
                  <p>• Yellow/Orange zones (40-80): Transition periods, reduce DCA frequency</p>
                  <p>• Red zones (80-100): Bull market peaks, consider profit-taking</p>
                  <p>• Purple markers (H): Bitcoin halving events creating supply shocks</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Current Price</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">${cryptoData.price.toLocaleString()}</div>
            <div className="mt-4">
              <div className="flex justify-center space-x-2 mb-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPriceTimeframe("1W")}
                  className={`text-xs px-2 py-1 ${
                    priceTimeframe === "1W"
                      ? "bg-gray-600 text-white hover:bg-gray-500"
                      : "text-gray-400 hover:text-white hover:bg-gray-800"
                  }`}
                >
                  1W
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPriceTimeframe("1M")}
                  className={`text-xs px-2 py-1 ${
                    priceTimeframe === "1M"
                      ? "bg-gray-600 text-white hover:bg-gray-500"
                      : "text-gray-400 hover:text-white hover:bg-gray-800"
                  }`}
                >
                  1M
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPriceTimeframe("1Y")}
                  className={`text-xs px-2 py-1 ${
                    priceTimeframe === "1Y"
                      ? "bg-gray-600 text-white hover:bg-gray-500"
                      : "text-gray-400 hover:text-white hover:bg-gray-800"
                  }`}
                >
                  1Y
                </Button>
              </div>
              <div className="h-[80px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={getPriceDataForTimeframe(priceTimeframe)}>
                    <XAxis
                      dataKey="date"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: "#9ca3af" }}
                      interval="preserveStartEnd"
                    />
                    <YAxis hide />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1f2937",
                        border: "1px solid #374151",
                        borderRadius: "6px",
                        fontSize: "12px",
                      }}
                      labelStyle={{ color: "#f3f4f6" }}
                      formatter={(value: number) => [`$${value.toLocaleString()}`, "Price"]}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 3, fill: "#3b82f6" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`${getStatusBgColor(cryptoData.mvrvStatus)}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">MVRV Ratio</CardTitle>
            <CardDescription className="text-xs text-gray-500">Market Value to Realized Value</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getStatusColor(cryptoData.mvrvStatus)}`}>
              {cryptoData.mvrv.toFixed(2)}
            </div>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">
              Compares current market cap to realized cap (price when coins last moved). Above 1.0 indicates market
              profit, below 1.0 suggests potential buying opportunities.
            </p>
            <p className={`text-xs font-medium mt-1 ${getStatusColor(cryptoData.mvrvStatus)}`}>
              {cryptoData.mvrvStatus === "bullish" && "Market in Profit"}
              {cryptoData.mvrvStatus === "bearish" && "Buying Opportunity"}
              {cryptoData.mvrvStatus === "neutral" && "Neutral Zone"}
            </p>
          </CardContent>
        </Card>

        <Card className={`${getStatusBgColor(cryptoData.nuplStatus)}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">NUPL</CardTitle>
            <CardDescription className="text-xs text-gray-500">Net Unrealized Profit/Loss</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${getStatusColor(cryptoData.nuplStatus)}`}>
              {cryptoData.nupl.toFixed(2)}
            </div>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed">
              Measures difference between unrealized profit and loss of holders. Negative values indicate capitulation,
              positive values suggest bullish sentiment.
            </p>
            <p className={`text-xs font-medium mt-1 ${getStatusColor(cryptoData.nuplStatus)}`}>
              {cryptoData.nuplStatus === "bullish" && "Bullish Sentiment"}
              {cryptoData.nuplStatus === "bearish" && "Capitulation Zone"}
              {cryptoData.nuplStatus === "neutral" && "Neutral Sentiment"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">Active Addresses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{cryptoData.activeAddresses.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Price & MVRV Chart */}
        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">Price & MVRV History</CardTitle>
            <CardDescription className="text-gray-400">
              Price and Market Value to Realized Value ratio over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={cryptoData.priceHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="date" stroke="#9ca3af" />
                  <YAxis yAxisId="price" orientation="left" stroke="#9ca3af" />
                  <YAxis yAxisId="mvrv" orientation="right" stroke="#9ca3af" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1f2937", border: "1px solid #374151", borderRadius: "8px" }}
                    labelStyle={{ color: "#f3f4f6" }}
                  />
                  <Line
                    yAxisId="price"
                    type="monotone"
                    dataKey="price"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    name="Price ($)"
                  />
                  <Line yAxisId="mvrv" type="monotone" dataKey="mvrv" stroke="#10b981" strokeWidth={2} name="MVRV" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Exchange Flows */}
        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">Exchange Flows</CardTitle>
            <CardDescription className="text-gray-400">Inflows vs Outflows from exchanges</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cryptoData.exchangeFlow}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="date" stroke="#9ca3af" />
                  <YAxis stroke="#9ca3af" />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1f2937", border: "1px solid #374151", borderRadius: "8px" }}
                  />
                  <Bar dataKey="inflows" fill="#ef4444" name="Inflows" />
                  <Bar dataKey="outflows" fill="#10b981" name="Outflows" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Holdings Distribution */}
        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">Holdings Distribution</CardTitle>
            <CardDescription className="text-gray-400">Distribution of holdings by investor type</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}%`}
                  >
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#1f2937", border: "1px solid #374151", borderRadius: "8px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Network Activity */}
        <Card className="bg-gray-500/5 border-gray-500/20">
          <CardHeader>
            <CardTitle className="text-white">Network Metrics</CardTitle>
            <CardDescription className="text-gray-400">Key network activity indicators</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Transaction Volume (24h)</span>
              <span className="text-white font-semibold">{cryptoData.transactionVolume}B</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Circulating Supply</span>
              <span className="text-white font-semibold">
                {cryptoData.supply}M {selectedCrypto}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Exchange Reserves</span>
              <span className="text-white font-semibold">2.1M {selectedCrypto}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-400">Whale Holdings</span>
              <span className="text-white font-semibold">{cryptoData.whaleHoldings}%</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
