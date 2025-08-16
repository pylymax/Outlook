import { NextResponse } from "next/server"

// CBBI (Colin Talks Crypto Bitcoin Bull Run Index) Implementation
// Based on the open-source methodology using 9 metrics to determine bull/bear market cycles

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get("symbol") || "bitcoin"

  if (!process.env.COINGECKO_API_KEY) {
    return NextResponse.json({ error: "CoinGecko API key not configured" }, { status: 500 })
  }

  try {
    // Fetch comprehensive Bitcoin data for CBBI calculation
    const [priceData, marketData, volumeData] = await Promise.all([
      // 365 days of price data for comprehensive analysis
      fetch(
        `https://api.coingecko.com/api/v3/coins/${symbol}/market_chart?vs_currency=usd&days=365&x_cg_demo_api_key=${process.env.COINGECKO_API_KEY}`,
      ),
      // Current market data
      fetch(`https://api.coingecko.com/api/v3/coins/${symbol}?x_cg_demo_api_key=${process.env.COINGECKO_API_KEY}`),
      // 90 days for volume analysis
      fetch(
        `https://api.coingecko.com/api/v3/coins/${symbol}/market_chart?vs_currency=usd&days=90&x_cg_demo_api_key=${process.env.COINGECKO_API_KEY}`,
      ),
    ])

    if (!priceData.ok || !marketData.ok || !volumeData.ok) {
      throw new Error("Failed to fetch data from CoinGecko")
    }

    const priceHistory = await priceData.json()
    const currentMarket = await marketData.json()
    const volumeHistory = await volumeData.json()

    // Extract price and volume arrays
    const prices = priceHistory.prices.map((p: [number, number]) => p[1])
    const volumes = volumeHistory.total_volumes.map((v: [number, number]) => v[1])
    const currentPrice = prices[prices.length - 1]

    // Calculate CBBI metrics (simplified version of the 9 metrics)
    const metrics = {
      // 1. RSI (Relative Strength Index)
      rsi: calculateRSI(prices.slice(-14)),

      // 2. Price vs 200-day MA
      ma200Ratio: currentPrice / calculateMA(prices, 200),

      // 3. Price vs 50-day MA
      ma50Ratio: currentPrice / calculateMA(prices, 50),

      // 4. Distance from ATH
      athDistance: 1 - currentPrice / currentMarket.market_data.ath.usd,

      // 5. Volume momentum
      volumeMomentum: calculateVolumeMomentum(volumes),

      // 6. Price momentum (30-day)
      priceMomentum: (currentPrice - prices[prices.length - 30]) / prices[prices.length - 30],

      // 7. Volatility index
      volatility: calculateVolatility(prices.slice(-30)),

      // 8. Market cap dominance proxy (simplified)
      marketCapTrend: calculateMarketCapTrend(prices.slice(-90)),

      // 9. Fear & Greed proxy
      fearGreedProxy: calculateFearGreedProxy(prices, volumes),
    }

    // Convert each metric to 0-100 scale with regression adjustments
    const normalizedMetrics = {
      rsi: normalizeRSI(metrics.rsi),
      ma200: normalizeMARatio(metrics.ma200Ratio),
      ma50: normalizeMARatio(metrics.ma50Ratio),
      ath: normalizeATHDistance(metrics.athDistance),
      volume: normalizeVolumeMomentum(metrics.volumeMomentum),
      momentum: normalizePriceMomentum(metrics.priceMomentum),
      volatility: normalizeVolatility(metrics.volatility),
      marketCap: normalizeMarketCapTrend(metrics.marketCapTrend),
      fearGreed: normalizeFearGreed(metrics.fearGreedProxy),
    }

    // Calculate composite CBBI score (average of all metrics)
    const cbbiScore = Math.round(Object.values(normalizedMetrics).reduce((sum, value) => sum + value, 0) / 9)

    // Determine market phase
    let phase = "Neutral"
    let signal = "HOLD"
    let color = "text-gray-400"

    if (cbbiScore <= 20) {
      phase = "Extreme Fear - Major Buying Opportunity"
      signal = "STRONG BUY"
      color = "text-green-400"
    } else if (cbbiScore <= 40) {
      phase = "Fear - Good Buying Opportunity"
      signal = "BUY"
      color = "text-green-300"
    } else if (cbbiScore <= 60) {
      phase = "Neutral - Accumulation Phase"
      signal = "HOLD"
      color = "text-gray-400"
    } else if (cbbiScore <= 80) {
      phase = "Greed - Consider Taking Profits"
      signal = "SELL"
      color = "text-orange-400"
    } else {
      phase = "Extreme Greed - Major Selling Opportunity"
      signal = "STRONG SELL"
      color = "text-red-400"
    }

    return NextResponse.json({
      symbol: symbol.toUpperCase(),
      cbbi_score: cbbiScore,
      phase,
      signal,
      color,
      metrics: normalizedMetrics,
      raw_metrics: metrics,
      current_price: currentPrice,
      last_updated: new Date().toISOString(),
    })
  } catch (error) {
    console.error("CBBI API Error:", error)
    return NextResponse.json({ error: "Failed to calculate CBBI" }, { status: 500 })
  }
}

// Helper functions for CBBI calculations
function calculateRSI(prices: number[], period = 14): number {
  if (prices.length < period + 1) return 50

  let gains = 0
  let losses = 0

  for (let i = 1; i < period + 1; i++) {
    const change = prices[i] - prices[i - 1]
    if (change > 0) gains += change
    else losses -= change
  }

  const avgGain = gains / period
  const avgLoss = losses / period
  const rs = avgGain / avgLoss

  return 100 - 100 / (1 + rs)
}

function calculateMA(prices: number[], period: number): number {
  if (prices.length < period) return prices[prices.length - 1]
  return prices.slice(-period).reduce((sum, price) => sum + price, 0) / period
}

function calculateVolumeMomentum(volumes: number[]): number {
  if (volumes.length < 20) return 0
  const recent = volumes.slice(-10).reduce((sum, v) => sum + v, 0) / 10
  const older = volumes.slice(-20, -10).reduce((sum, v) => sum + v, 0) / 10
  return (recent - older) / older
}

function calculateVolatility(prices: number[]): number {
  if (prices.length < 2) return 0
  const returns = prices.slice(1).map((price, i) => Math.log(price / prices[i]))
  const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length
  return Math.sqrt(variance) * Math.sqrt(365) // Annualized volatility
}

function calculateMarketCapTrend(prices: number[]): number {
  if (prices.length < 30) return 0
  const recent = prices.slice(-30).reduce((sum, p) => sum + p, 0) / 30
  const older = prices.slice(0, 30).reduce((sum, p) => sum + p, 0) / 30
  return (recent - older) / older
}

function calculateFearGreedProxy(prices: number[], volumes: number[]): number {
  const priceChange = (prices[prices.length - 1] - prices[prices.length - 7]) / prices[prices.length - 7]
  const volumeChange =
    volumes.length > 7 ? (volumes[volumes.length - 1] - volumes[volumes.length - 7]) / volumes[volumes.length - 7] : 0
  return (priceChange + volumeChange) / 2
}

// Normalization functions (convert raw metrics to 0-100 scale)
function normalizeRSI(rsi: number): number {
  return Math.max(0, Math.min(100, rsi))
}

function normalizeMARatio(ratio: number): number {
  // Above MA = bullish, below = bearish
  return Math.max(0, Math.min(100, (ratio - 0.5) * 100 + 50))
}

function normalizeATHDistance(distance: number): number {
  // Closer to ATH = more bullish
  return Math.max(0, Math.min(100, (1 - distance) * 100))
}

function normalizeVolumeMomentum(momentum: number): number {
  return Math.max(0, Math.min(100, momentum * 100 + 50))
}

function normalizePriceMomentum(momentum: number): number {
  return Math.max(0, Math.min(100, momentum * 200 + 50))
}

function normalizeVolatility(volatility: number): number {
  // Lower volatility = more stable/bullish
  return Math.max(0, Math.min(100, 100 - volatility * 100))
}

function normalizeMarketCapTrend(trend: number): number {
  return Math.max(0, Math.min(100, trend * 100 + 50))
}

function normalizeFearGreed(proxy: number): number {
  return Math.max(0, Math.min(100, proxy * 100 + 50))
}

// Enable caching for 2 hours (CBBI updates every 2 hours)
export const revalidate = 7200
