import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get("symbol")?.toUpperCase()

  if (!symbol || !["BTC", "ETH"].includes(symbol)) {
    return NextResponse.json({ error: "Only BTC and ETH are supported" }, { status: 400 })
  }

  const apiKey = process.env.COINGECKO_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: "CoinGecko API key not configured" }, { status: 500 })
  }

  try {
    const coinId = symbol === "BTC" ? "bitcoin" : "ethereum"
    const headers = { "x-cg-demo-api-key": apiKey }

    // Get comprehensive market data
    const [currentResponse, historyResponse, globalResponse] = await Promise.all([
      fetch(
        `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`,
        { headers, next: { revalidate: 86400 } },
      ),
      fetch(`https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=200&interval=daily`, {
        headers,
        next: { revalidate: 86400 },
      }),
      fetch(`https://api.coingecko.com/api/v3/global`, { headers, next: { revalidate: 86400 } }),
    ])

    if (!currentResponse.ok || !historyResponse.ok || !globalResponse.ok) {
      throw new Error(`CoinGecko API error`)
    }

    const currentData = await currentResponse.json()
    const historyData = await historyResponse.json()
    const globalData = await globalResponse.json()

    const currentPrice = currentData.market_data.current_price.usd
    const athPrice = currentData.market_data.ath.usd
    const marketCap = currentData.market_data.market_cap.usd
    const volume24h = currentData.market_data.total_volume.usd
    const prices = historyData.prices.map((p: [number, number]) => p[1])
    const volumes = historyData.total_volumes.map((v: [number, number]) => v[1])

    // Calculate RSI (14-day)
    const calculateRSI = (prices: number[], period = 14) => {
      if (prices.length < period + 1) return 50

      let gains = 0,
        losses = 0
      for (let i = prices.length - period; i < prices.length; i++) {
        const change = prices[i] - prices[i - 1]
        if (change > 0) gains += change
        else losses -= change
      }

      const avgGain = gains / period
      const avgLoss = losses / period
      const rs = avgGain / avgLoss
      return 100 - 100 / (1 + rs)
    }

    // Calculate Moving Averages
    const calculateMA = (prices: number[], period: number) => {
      if (prices.length < period) return currentPrice
      const recent = prices.slice(-period)
      return recent.reduce((sum, price) => sum + price, 0) / period
    }

    // Calculate Volatility (standard deviation of returns)
    const calculateVolatility = (prices: number[]) => {
      if (prices.length < 30) return 0
      const returns = []
      for (let i = 1; i < prices.length; i++) {
        returns.push((prices[i] - prices[i - 1]) / prices[i - 1])
      }
      const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length
      const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length
      return Math.sqrt(variance) * 100
    }

    const rsi = calculateRSI(prices)
    const ma50 = calculateMA(prices, 50)
    const ma200 = calculateMA(prices, 200)
    const distanceFromATH = ((currentPrice - athPrice) / athPrice) * 100
    const volatility = calculateVolatility(prices.slice(-30))

    // Volume analysis
    const avgVolume = volumes.slice(-30).reduce((sum, v) => sum + v, 0) / 30
    const volumeRatio = volume24h / avgVolume

    // Market dominance
    const totalMarketCap = globalData.data.total_market_cap.usd
    const dominance = (marketCap / totalMarketCap) * 100

    // DCA Score (0-100, higher = better buying opportunity)
    let dcaScore = 50 // Start neutral

    // RSI factors (oversold = good for DCA)
    if (rsi < 30) dcaScore += 25
    else if (rsi < 40) dcaScore += 15
    else if (rsi > 70) dcaScore -= 20

    // Distance from ATH (further = better for DCA)
    if (distanceFromATH < -50) dcaScore += 20
    else if (distanceFromATH < -30) dcaScore += 10
    else if (distanceFromATH > -10) dcaScore -= 15

    // Moving average position
    if (currentPrice < ma200) dcaScore += 15 // Below long-term trend
    if (currentPrice < ma50) dcaScore += 10 // Below medium-term trend

    // High volatility can indicate good DCA opportunities
    if (volatility > 5) dcaScore += 10

    // Clamp score between 0-100
    dcaScore = Math.max(0, Math.min(100, dcaScore))

    // Determine DCA signal
    let dcaSignal: "STRONG_BUY" | "BUY" | "NEUTRAL" | "AVOID"
    let dcaColor: string

    if (dcaScore >= 75) {
      dcaSignal = "STRONG_BUY"
      dcaColor = "#10b981" // Green
    } else if (dcaScore >= 60) {
      dcaSignal = "BUY"
      dcaColor = "#22c55e" // Light green
    } else if (dcaScore >= 40) {
      dcaSignal = "NEUTRAL"
      dcaColor = "#6b7280" // Gray
    } else {
      dcaSignal = "AVOID"
      dcaColor = "#ef4444" // Red
    }

    return NextResponse.json({
      symbol,
      currentPrice,
      athPrice,
      distanceFromATH,
      rsi,
      ma50,
      ma200,
      volatility,
      volumeRatio,
      dominance,
      dcaScore,
      dcaSignal,
      dcaColor,
      timestamp: new Date().toISOString(),
      indicators: {
        rsiStatus: rsi < 30 ? "OVERSOLD" : rsi > 70 ? "OVERBOUGHT" : "NEUTRAL",
        trendStatus:
          currentPrice > ma50 && currentPrice > ma200
            ? "UPTREND"
            : currentPrice < ma50 && currentPrice < ma200
              ? "DOWNTREND"
              : "SIDEWAYS",
        volatilityStatus: volatility > 5 ? "HIGH" : volatility < 2 ? "LOW" : "MODERATE",
      },
    })
  } catch (error) {
    console.error("Valuation API error:", error)
    return NextResponse.json(
      { error: "Failed to fetch valuation data", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    )
  }
}
